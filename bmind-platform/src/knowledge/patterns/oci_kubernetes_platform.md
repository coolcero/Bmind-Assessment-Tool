# OCI Kubernetes Platform (OKE)

## Overview
Arquitectura recomendada para plataformas Cloud-Native construidas sobre microservicios y contenedores usando Oracle Container Engine for Kubernetes (OKE).

## Componentes Principales
1. **Network (Capa 1):**
   - VCN (Virtual Cloud Network)
   - 3 Subredes Privadas para Worker Nodes
   - 1 Subred Pública para Load Balancers del Ingress
   - NAT Gateway para descargas de imágenes Docker de internet.

2. **Compute (Capa 2):**
   - Cluster OKE (Enhanced Cluster recomendado para entornos de producción)
   - Worker Nodes: VM.Standard.E4.Flex o Ampere A1 (ARM para máximo costo-beneficio)
   - Oracle Cloud Infrastructure Registry (OCIR) para almacenar imágenes Docker.

3. **Data (Capa 3):**
   - Autonomous Database (Transaction Processing) Serverless.
   - OCI Cache con Redis para sesiones en memoria.
   - OCI Object Storage para assets estáticos.

## Mejores Prácticas Bmind
- Implementar Nginx Ingress Controller con Cert-Manager para terminación SSL automática.
- Mantener los Node Pools y el API de control de OKE en subredes privadas.
- Con Integración CI/CD: Utilizar OCI DevOps Services.
