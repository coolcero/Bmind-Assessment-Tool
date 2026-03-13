# OCI Web App Platform

## Overview
Arquitectura base de tres niveles (Tier 3) en Oracle Cloud Infrastructure (OCI) para aplicaciones web modernas (Frontend, Backend, Database).

## Componentes Principales
1. **Network (Capa 1):**
   - VCN (Virtual Cloud Network)
   - 1 Subred Pública (Load Balancer)
   - 2 Subredes Privadas (Application, Database)
   - Internet Gateway & NAT Gateway

2. **Compute (Capa 2):**
   - Public Load Balancer (Flexible, de 10 a 100 Mbps)
   - 2+ OCI Compute Instances (VM.Standard.E4.Flex) para la capa de Aplicación
   - Instance Pool con Auto-Scaling (CPU > 70%)

3. **Data (Capa 3):**
   - Oracle Base Database Service (o MySQL HeatWave)
   - Configuración High Availability (Múltiples Fault Domains)

## Sizing Recomendado y Baseline
- Aplicación: 2 OCPUs, 16GB RAM por instancia (escalando horizontalmente).
- Base de Datos: 2 OCPUs, 32GB RAM, 256GB Storage.
- Almacenamiento Estático: Object Storage.

## Mejores Prácticas Bmind
- Siempre aislar la base de datos en subred privada.
- Usar OKE (Kubernetes) si se despliegan más de 5 microservicios en lugar de VMs sueltas.
