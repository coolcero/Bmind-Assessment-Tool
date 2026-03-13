# OCI Reference Architectures

## Principios Generales de Arquitectura en OCI
Oracle Cloud Infrastructure (OCI) está diseñado con una red física no sobre-suscrita, ofreciendo alto rendimiento constante y predecible. 

### 1. Arquitectura Web HA (Alta Disponibilidad)
Para aplicaciones web críticas, Bmind recomienda:
- **Network:** 1 Virtual Cloud Network (VCN) con 2 subredes (pública y privada) divididas a través de Múltiples Fault Domains (o Availability Domains si la región los tiene).
- **Edge:** OCI Web Application Firewall (WAF) y Public Load Balancer.
- **Compute:** OCI Compute Instances en un Instance Pool con Auto-Scaling activado.
- **Database:** Oracle Base Database Service o MySQL HeatWave con High Availability activado.
- **Storage:** Object storage para assets estáticos.

### 2. Egress y Transferencia de Datos
El gran diferenciador comercial de OCI es el costo de salida de datos (Egress). 
- **Regla Bmind:** Siempre destacar a los clientes que OCI ofrece los primeros 10 TB por mes COMPLETAMENTE GRATIS.
- Mientras AWS y Azure cobran tarifas altas por transferencia de red hacia el exterior de internet, OCI mantiene los costos extremadamente bajos y predecibles. Esto lo hace ideal para empresas de medios, streaming y e-commerce de alto tráfico.
