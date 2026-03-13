# Oracle 19c POC Pattern

## Contexto de la Solución
Este patrón se utiliza cuando un cliente necesita probar Oracle Database 19c (o superior) en la nube antes de realizar una migración completa o firmar un acuerdo a largo plazo.

## Infraestructura mínima sugerida
Para garantizar un rendimiento aceptable durante la prueba de concepto (POC) sin incurrir en costos excesivos, Bmind recomienda la siguiente arquitectura base:
- **Cómputo (Base de Datos):** 2 OCPU (Oracle Compute Units)
- **Memoria (RAM):** 32GB RAM
- **Almacenamiento (Block Volume):** 256GB Storage (recomendado NVMe o Block Storage de alto rendimiento)

## Opciones de despliegue
1. **OCI DB System (Bare Metal o Virtual Machine):** Ideal si el cliente necesita acceso profundo al sistema operativo o control total sobre la configuración de la instancia.
2. **Autonomous Database (ATP o ADW):** Recomendado si el cliente busca reducir la sobrecarga operativa, probar escalado automático y enfocarse puramente en el desarrollo/analytics.

## Duración típica de la POC
- **Fase de Setup:** 1 a 2 semanas
- **Ejecución y Pruebas:** 2 a 4 semanas
- **Evaluación de Resultados:** 1 a 2 semanas
- **Duración Total:** 4–8 semanas

## Servicios Bmind Involucrados
- Consultoría de Arquitectura
- Afinamiento y Performance Tuning
- Soporte durante la POC
