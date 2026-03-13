"""
=============================================================================
 Bmind - Assessment Tool MVP
 Aplicación comercial B2B para evaluar infraestructuras de clientes
 del sector educación y demostrar el valor de OCI + Red Hat.
 
 Ejecutar con: streamlit run app.py
=============================================================================
"""

import streamlit as st
import numpy as np
import pandas as pd
import time

# --- Intentar importar la librería de Google Gemini ---
try:
    import google.generativeai as genai
    GEMINI_DISPONIBLE = True
except ImportError:
    GEMINI_DISPONIBLE = False

# =============================================================================
# CONFIGURACIÓN DE PÁGINA
# =============================================================================
st.set_page_config(
    page_title="Bmind - Assessment Tool",
    page_icon="🏗️",
    layout="wide",
    initial_sidebar_state="expanded",
)

# =============================================================================
# ESTILOS CSS PERSONALIZADOS
# =============================================================================
st.markdown("""
<style>
    /* --- Tipografía global --- */
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
    html, body, [class*="css"] { font-family: 'Inter', sans-serif; }

    /* --- Sidebar --- */
    section[data-testid="stSidebar"] {
        background: linear-gradient(180deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
    }
    section[data-testid="stSidebar"] .stMarkdown h1,
    section[data-testid="stSidebar"] .stMarkdown h2,
    section[data-testid="stSidebar"] .stMarkdown h3,
    section[data-testid="stSidebar"] .stMarkdown p,
    section[data-testid="stSidebar"] .stMarkdown label {
        color: #e0e0e0 !important;
    }

    /* --- Encabezado de columna --- */
    .column-header {
        background: linear-gradient(135deg, #0f3460, #533483);
        color: white;
        padding: 0.8rem 1.2rem;
        border-radius: 10px;
        margin-bottom: 1rem;
        font-weight: 600;
        font-size: 1.1rem;
        box-shadow: 0 4px 15px rgba(83, 52, 131, 0.3);
    }

    /* --- Tarjetas visuales --- */
    .visual-card {
        background: rgba(255,255,255,0.03);
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 12px;
        padding: 1.5rem;
        margin-bottom: 1rem;
        backdrop-filter: blur(10px);
    }

    /* --- Alerta de impacto (rojo) --- */
    .alerta-impacto {
        background: linear-gradient(135deg, #ff416c, #ff4b2b);
        color: white;
        padding: 1.2rem;
        border-radius: 10px;
        font-weight: 600;
        text-align: center;
        box-shadow: 0 4px 20px rgba(255, 65, 108, 0.4);
        animation: pulso 2s infinite;
        margin: 1rem 0;
    }

    /* --- Alerta de éxito (verde) --- */
    .alerta-exito {
        background: linear-gradient(135deg, #11998e, #38ef7d);
        color: white;
        padding: 1.2rem;
        border-radius: 10px;
        font-weight: 600;
        text-align: center;
        box-shadow: 0 4px 20px rgba(56, 239, 125, 0.3);
        margin: 1rem 0;
    }

    /* --- Animación de pulso --- */
    @keyframes pulso {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.01); }
    }

    /* --- Mensaje de espera --- */
    .waiting-msg {
        text-align: center;
        color: #888;
        padding: 3rem 1rem;
        font-style: italic;
        border: 2px dashed rgba(255,255,255,0.1);
        border-radius: 12px;
        margin-top: 1rem;
    }

    /* --- Logo sidebar --- */
    .sidebar-logo {
        text-align: center;
        padding: 1rem 0 0.5rem 0;
    }
    .sidebar-logo h1 {
        background: linear-gradient(135deg, #38ef7d, #11998e);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        font-size: 1.8rem;
        margin-bottom: 0;
    }
    .sidebar-logo p {
        color: #aaa !important;
        font-size: 0.85rem;
        margin-top: 0.2rem;
    }

    /* --- Botones estilizados --- */
    .stButton > button {
        border-radius: 8px;
        font-weight: 600;
        transition: all 0.3s ease;
    }
    .stButton > button:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    }
</style>
""", unsafe_allow_html=True)


# =============================================================================
# SYSTEM PROMPT PARA EL AGENTE DE IA
# =============================================================================
SYSTEM_PROMPT = (
    "Eres el Arquitecto Cloud Principal de Bmind, expertos en mejorar plataformas "
    "tecnológicas de clientes integrando OCI y Red Hat. Estás hablando con un prospecto "
    "del sector educación. Tu objetivo es detectar dolores operativos (ej. caídas en época "
    "de matrículas) sin pedir datos técnicos complejos. Traduce problemas de TI a impacto "
    "de negocio. Aplica el 'Protocolo de Transparencia': si su infraestructura es sana y "
    "no requiere migración core, dilo explícitamente para generar confianza, sugiriendo "
    "solo optimizaciones menores."
)


# =============================================================================
# INICIALIZACIÓN DE SESSION STATE
# =============================================================================
if "mensajes" not in st.session_state:
    st.session_state.mensajes = []

if "simulacion_ejecutada" not in st.session_state:
    st.session_state.simulacion_ejecutada = False

if "solucion_aplicada" not in st.session_state:
    st.session_state.solucion_aplicada = False

if "api_key_configurada" not in st.session_state:
    st.session_state.api_key_configurada = False

if "modelo_gemini" not in st.session_state:
    st.session_state.modelo_gemini = None

if "chat_gemini" not in st.session_state:
    st.session_state.chat_gemini = None


# =============================================================================
# FUNCIONES AUXILIARES
# =============================================================================

def generar_datos_colapso() -> pd.DataFrame:
    """
    Genera datos simulados de CPU y RAM de un servidor que colapsa
    bajo un pico de carga (época de matrículas).
    La carga sube hasta ~100% y luego cae a 0 por un crash.
    """
    np.random.seed(42)
    tiempo = np.arange(0, 60)  # 60 minutos de simulación

    # Fase 1: carga normal (0-15 min) ~30-50%
    cpu_normal = np.random.uniform(30, 50, 15)
    ram_normal = np.random.uniform(35, 55, 15)

    # Fase 2: incremento por pico de matrículas (15-35 min) sube a ~95-100%
    cpu_subida = np.linspace(50, 98, 20) + np.random.uniform(-3, 3, 20)
    ram_subida = np.linspace(55, 99, 20) + np.random.uniform(-2, 2, 20)

    # Fase 3: crash del sistema (35-40 min) cae violentamente a 0
    cpu_crash = np.linspace(98, 0, 5) + np.random.uniform(-2, 2, 5)
    ram_crash = np.linspace(99, 0, 5) + np.random.uniform(-1, 1, 5)

    # Fase 4: sistema caído (40-60 min) permanece en 0
    cpu_caido = np.random.uniform(0, 3, 20)
    ram_caido = np.random.uniform(0, 2, 20)

    cpu = np.clip(np.concatenate([cpu_normal, cpu_subida, cpu_crash, cpu_caido]), 0, 100)
    ram = np.clip(np.concatenate([ram_normal, ram_subida, ram_crash, ram_caido]), 0, 100)

    return pd.DataFrame({
        "Minuto": tiempo,
        "CPU (%)": cpu,
        "RAM (%)": ram,
    }).set_index("Minuto")


def generar_datos_optimizados() -> pd.DataFrame:
    """
    Genera datos simulados de CPU y RAM después de aplicar la solución
    Bmind (OCI + Red Hat). Carga distribuida y estable entre 55-70%.
    """
    np.random.seed(99)
    tiempo = np.arange(0, 60)

    # Fase 1: carga normal (0-15 min) ~30-45%
    cpu_normal = np.random.uniform(30, 45, 15)
    ram_normal = np.random.uniform(35, 45, 15)

    # Fase 2: pico de matrículas manejado (15-45 min) sube estable a ~60-70%
    cpu_pico = np.random.uniform(58, 72, 30) 
    ram_pico = np.random.uniform(55, 68, 30)

    # Fase 3: retorno a normalidad (45-60 min) baja gradualmente
    cpu_bajada = np.linspace(65, 40, 15) + np.random.uniform(-3, 3, 15)
    ram_bajada = np.linspace(60, 38, 15) + np.random.uniform(-2, 2, 15)

    cpu = np.clip(np.concatenate([cpu_normal, cpu_pico, cpu_bajada]), 0, 100)
    ram = np.clip(np.concatenate([ram_normal, ram_pico, ram_bajada]), 0, 100)

    return pd.DataFrame({
        "Minuto": tiempo,
        "CPU (%)": cpu,
        "RAM (%)": ram,
    }).set_index("Minuto")


def configurar_gemini(api_key: str) -> bool:
    """
    Configura la conexión con Google Gemini usando la API key proporcionada.
    Retorna True si la configuración fue exitosa, False en caso contrario.
    """
    if not GEMINI_DISPONIBLE:
        st.sidebar.error(
            "⚠️ La librería `google-generativeai` no está instalada. "
            "Ejecuta: `pip install google-generativeai`"
        )
        return False

    try:
        genai.configure(api_key=api_key)
        modelo = genai.GenerativeModel(
            model_name="gemini-2.5-flash",
            system_instruction=SYSTEM_PROMPT,
        )
        # Iniciar la sesión de chat con historial vacío
        st.session_state.modelo_gemini = modelo
        st.session_state.chat_gemini = modelo.start_chat(history=[])
        st.session_state.api_key_configurada = True
        return True
    except Exception as e:
        st.sidebar.error(f"❌ Error al configurar Gemini: {e}")
        st.session_state.api_key_configurada = False
        return False


def obtener_respuesta_gemini(mensaje_usuario: str) -> str:
    """
    Envía un mensaje al modelo Gemini y retorna la respuesta.
    Maneja errores de la API de forma elegante.
    """
    try:
        respuesta = st.session_state.chat_gemini.send_message(mensaje_usuario)
        return respuesta.text
    except Exception as e:
        return f"⚠️ Error al comunicarse con Gemini: {str(e)}"


def limpiar_historial():
    """Limpia el historial de chat y reinicia los estados de simulación."""
    st.session_state.mensajes = []
    st.session_state.simulacion_ejecutada = False
    st.session_state.solucion_aplicada = False
    # Reiniciar la sesión de chat en Gemini si está configurada
    if st.session_state.modelo_gemini is not None:
        st.session_state.chat_gemini = st.session_state.modelo_gemini.start_chat(history=[])


# --- PLACEHOLDER: Integración futura con CRM y ecosistema interno ---
def enviar_a_crm(datos_cliente: dict = None):
    """
    [PLACEHOLDER] Función para enviar datos al ecosistema interno de Bmind.
    
    Futuras integraciones:
    
    1. VTIGER CRM - Creación de Lead/Oportunidad
       -----------------------------------------------
       # import requests
       # VTIGER_URL = "https://tu-instancia.vtiger.com/webservice.php"
       # VTIGER_API_KEY = "tu-api-key"
       # 
       # def crear_lead_vtiger(datos):
       #     payload = {
       #         "operation": "create",
       #         "sessionName": session_id,
       #         "elementType": "Leads",
       #         "element": json.dumps({
       #             "lastname": datos["nombre_contacto"],
       #             "company": datos["empresa"],
       #             "industry": "Education",
       #             "leadsource": "Bmind Assessment Tool",
       #             "description": datos["resumen_assessment"],
       #         })
       #     }
       #     response = requests.post(VTIGER_URL, data=payload)
       #     return response.json()
    
    2. ODOO - Pre-configuración de Proyecto
       -----------------------------------------------
       # import xmlrpc.client
       # ODOO_URL = "https://tu-instancia.odoo.com"
       # ODOO_DB = "nombre_db"
       # ODOO_USER = "usuario"
       # ODOO_PASS = "contraseña"
       # 
       # def crear_proyecto_odoo(datos):
       #     common = xmlrpc.client.ServerProxy(f'{ODOO_URL}/xmlrpc/2/common')
       #     uid = common.authenticate(ODOO_DB, ODOO_USER, ODOO_PASS, {})
       #     models = xmlrpc.client.ServerProxy(f'{ODOO_URL}/xmlrpc/2/object')
       #     project_id = models.execute_kw(
       #         ODOO_DB, uid, ODOO_PASS,
       #         'project.project', 'create',
       #         [{'name': f"Assessment - {datos['empresa']}",
       #           'description': datos['resumen_assessment']}]
       #     )
       #     return project_id
    
    3. ONBMIND (Framework Propietario) - Sincronización
       -----------------------------------------------
       # from onbmind import OnbmindClient
       # 
       # def sincronizar_onbmind(datos):
       #     client = OnbmindClient(api_key="tu-api-key")
       #     resultado = client.crear_oportunidad({
       #         "origen": "assessment_tool",
       #         "sector": "educacion",
       #         "datos_assessment": datos,
       #         "productos_sugeridos": ["OCI", "Red Hat"],
       #     })
       #     return resultado
    """
    # Por ahora, solo mostramos un mensaje de éxito simulado
    st.success(
        "✅ **Propuesta generada exitosamente.**\n\n"
        "📋 Lead creado en CRM (Vtiger) — *pendiente de integración*\n\n"
        "📁 Proyecto pre-configurado en Odoo — *pendiente de integración*\n\n"
        "🔗 Sincronizado con Onbmind — *pendiente de integración*"
    )


# =============================================================================
# SIDEBAR (BARRA LATERAL)
# =============================================================================
with st.sidebar:
    # Logo y título
    st.markdown("""
    <div class="sidebar-logo">
        <h1>🏗️ Bmind</h1>
        <p>Assessment Tool</p>
    </div>
    """, unsafe_allow_html=True)

    st.divider()

    # --- Campo para la API Key de Gemini ---
    st.markdown("### 🔑 Configuración API")
    api_key = st.text_input(
        "API Key de Google Gemini",
        type="password",
        placeholder="Ingresa tu API Key aquí...",
        help="Obtén tu API Key en https://aistudio.google.com/apikey",
    )

    # Configurar Gemini al ingresar la key
    if api_key:
        if not st.session_state.api_key_configurada:
            with st.spinner("Conectando con Gemini..."):
                exito = configurar_gemini(api_key)
            if exito:
                st.success("✅ Gemini conectado")
    else:
        st.session_state.api_key_configurada = False
        st.info("Ingresa tu API Key para comenzar.")

    st.divider()

    # --- Botón para limpiar historial ---
    st.markdown("### 🧹 Controles")
    if st.button("🗑️ Limpiar Historial de Chat", use_container_width=True):
        limpiar_historial()
        st.rerun()

    st.divider()

    # --- Información adicional ---
    st.markdown("### ℹ️ Acerca de")
    st.caption(
        "Esta herramienta evalúa la infraestructura tecnológica de "
        "instituciones educativas y demuestra cómo **OCI + Red Hat** "
        "pueden optimizar su rendimiento."
    )
    st.caption("v1.0 MVP — Bmind © 2026")


# =============================================================================
# LAYOUT PRINCIPAL (DOS COLUMNAS)
# =============================================================================
col_chat, col_visual = st.columns([3, 2], gap="large")

# =============================================================================
# COLUMNA IZQUIERDA (60%) — CHAT ASSESSMENT
# =============================================================================
with col_chat:
    st.markdown(
        '<div class="column-header">💬 Chat Assessment — Arquitecto Cloud Bmind</div>',
        unsafe_allow_html=True,
    )

    # --- Contenedor del historial de chat ---
    chat_container = st.container(height=520)

    with chat_container:
        # Mensaje de bienvenida si el historial está vacío
        if not st.session_state.mensajes:
            with st.chat_message("assistant", avatar="🏗️"):
                st.markdown(
                    "¡Hola! 👋 Soy el **Arquitecto Cloud de Bmind**. "
                    "Estoy aquí para entender los retos tecnológicos de su institución educativa "
                    "y explorar cómo podemos ayudarles.\n\n"
                    "Cuénteme, **¿cómo les ha ido con su plataforma tecnológica en las "
                    "últimas épocas de matrícula?** ¿Han experimentado algún inconveniente?"
                )

        # Mostrar el historial de mensajes
        for mensaje in st.session_state.mensajes:
            avatar = "👤" if mensaje["role"] == "user" else "🏗️"
            with st.chat_message(mensaje["role"], avatar=avatar):
                st.markdown(mensaje["content"])

    # --- Campo de entrada del chat ---
    prompt_usuario = st.chat_input(
        "Escribe tu mensaje aquí...",
        disabled=not st.session_state.api_key_configurada,
    )

    # Procesar el mensaje del usuario
    if prompt_usuario:
        # Agregar mensaje del usuario al historial
        st.session_state.mensajes.append({"role": "user", "content": prompt_usuario})

        # Obtener respuesta de Gemini
        with st.spinner("Analizando..."):
            respuesta = obtener_respuesta_gemini(prompt_usuario)

        # Agregar la respuesta al historial
        st.session_state.mensajes.append({"role": "assistant", "content": respuesta})

        # Refrescar para mostrar los nuevos mensajes
        st.rerun()


# =============================================================================
# COLUMNA DERECHA (40%) — GEMELO DIGITAL VISUAL / SIMULADOR DE ESTRÉS
# =============================================================================
with col_visual:
    st.markdown(
        '<div class="column-header">📊 Gemelo Digital — Simulador de Infraestructura</div>',
        unsafe_allow_html=True,
    )

    # =========================================================================
    # ESTADO 1: Esperando datos (estado por defecto)
    # =========================================================================
    if not st.session_state.simulacion_ejecutada and not st.session_state.solucion_aplicada:

        st.markdown(
            '<div class="waiting-msg">'
            '⏳ <strong>Esperando datos del cliente...</strong><br><br>'
            'Inicia la conversación en el chat para evaluar la infraestructura '
            'del cliente. Luego usa el simulador para demostrar el impacto.'
            '</div>',
            unsafe_allow_html=True,
        )

        st.markdown("")  # Espaciador

        # Botón para iniciar la simulación
        if st.button(
            "🔥 Simular Pico de Matrículas",
            use_container_width=True,
            type="primary",
        ):
            st.session_state.simulacion_ejecutada = True
            st.session_state.solucion_aplicada = False
            st.rerun()

    # =========================================================================
    # ESTADO 2: Simulación de colapso ejecutada
    # =========================================================================
    elif st.session_state.simulacion_ejecutada and not st.session_state.solucion_aplicada:

        st.markdown("#### 📈 Monitoreo en Tiempo Real — Servidor Principal")

        # Generar y mostrar el gráfico de colapso
        datos_colapso = generar_datos_colapso()
        st.line_chart(
            datos_colapso,
            color=["#ff4b2b", "#ff9800"],
            use_container_width=True,
        )

        # Alerta de impacto
        st.markdown(
            '<div class="alerta-impacto">'
            '🚨 <strong>ALERTA CRÍTICA</strong><br>'
            'Impacto: Caída del sistema.<br>'
            'Tiempo de inactividad estimado: <strong>3 horas</strong>.<br>'
            '📉 Pérdida estimada: ~450 matrículas no procesadas.'
            '</div>',
            unsafe_allow_html=True,
        )

        # Métricas de impacto
        m1, m2, m3 = st.columns(3)
        m1.metric("Disponibilidad", "0%", "-100%")
        m2.metric("Usuarios afectados", "2,500+", "Todos")
        m3.metric("Tiempo caído", "3h", "+3h")

        st.markdown("")  # Espaciador

        # Botón para aplicar la solución
        if st.button(
            "✅ Aplicar Solución Bmind (Oracle + Red Hat)",
            use_container_width=True,
            type="primary",
        ):
            st.session_state.solucion_aplicada = True
            st.rerun()

        # Botón para reiniciar la simulación
        if st.button("↩️ Reiniciar Simulación", use_container_width=True):
            st.session_state.simulacion_ejecutada = False
            st.session_state.solucion_aplicada = False
            st.rerun()

    # =========================================================================
    # ESTADO 3: Solución aplicada — infraestructura optimizada
    # =========================================================================
    elif st.session_state.solucion_aplicada:

        st.markdown("#### 📈 Monitoreo en Tiempo Real — Clúster OCI + Red Hat")

        # Generar y mostrar el gráfico optimizado
        datos_optimizados = generar_datos_optimizados()
        st.line_chart(
            datos_optimizados,
            color=["#11998e", "#38ef7d"],
            use_container_width=True,
        )

        # Alerta de éxito
        st.markdown(
            '<div class="alerta-exito">'
            '✅ <strong>INFRAESTRUCTURA OPTIMIZADA Y ESTABLE</strong><br>'
            'Clúster OCI con Red Hat OpenShift gestionando la carga.<br>'
            'Auto-escalado activado. Sin interrupciones de servicio.'
            '</div>',
            unsafe_allow_html=True,
        )

        # Métricas positivas
        m1, m2, m3 = st.columns(3)
        m1.metric("Disponibilidad", "99.95%", "+99.95%")
        m2.metric("Carga promedio", "65%", "-35%")
        m3.metric("Tiempo de respuesta", "120ms", "-80%")

        st.divider()

        # --- Comparativa visual ---
        st.markdown("#### 🔄 Comparativa: Antes vs. Después")
        comp1, comp2 = st.columns(2)
        with comp1:
            st.markdown("**❌ Sin Bmind**")
            st.markdown("- Servidores on-premise saturados")
            st.markdown("- Caída en picos de demanda")
            st.markdown("- 3h+ de inactividad")
            st.markdown("- Pérdida de matrículas")
        with comp2:
            st.markdown("**✅ Con Bmind (OCI + Red Hat)**")
            st.markdown("- Clúster elástico en la nube")
            st.markdown("- Auto-escalado inteligente")
            st.markdown("- 99.95% de disponibilidad")
            st.markdown("- 0 matrículas perdidas")

        st.divider()

        # =================================================================
        # BOTÓN PARA GENERAR PROPUESTA Y ENVIAR A CRM
        # =================================================================
        st.markdown("#### 📄 Siguiente Paso")
        if st.button(
            "📋 Generar Propuesta y Enviar a CRM",
            use_container_width=True,
            type="primary",
        ):
            enviar_a_crm()

        # Botón para reiniciar la simulación
        st.markdown("")
        if st.button("↩️ Reiniciar Simulación", use_container_width=True):
            st.session_state.simulacion_ejecutada = False
            st.session_state.solucion_aplicada = False
            st.rerun()
