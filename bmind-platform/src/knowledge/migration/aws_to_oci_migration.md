# Migración de AWS a OCI

## Estrategia de Migración
Para clientes que migran desde Amazon Web Services (AWS) a Oracle Cloud Infrastructure (OCI), Bmind adopta una estrategia enfocada en la reducción de deuda técnica y en la equivalencia de servicios con optimización de costos.

## Equivalencias Técnicas Principales
- **AWS EC2** -> **OCI Compute (VM/BM)**
    *Ventaja OCI:* Flexibles shapes (puedes elegir exactamente número de OCPUs y memoria sin estar atado a tamaños de camiseta rígidos).
- **AWS S3** -> **OCI Object Storage**
    *Ventaja OCI:* Costo base más bajo y sin penalizaciones graves de Retrieval.
- **AWS RDS (Oracle/MySQL)** -> **OCI Base Database / MySQL HeatWave**
    *Ventaja OCI:* Para Oracle DB, el rendimiento en OCI es superior porque corre en infraestructura optimizada para Oracle. HeatWave ofrece Analytics en memoria cientos de veces más rápido que Aurora, al mismo o menor costo.
- **AWS Direct Connect** -> **OCI FastConnect**
    *Ventaja OCI:* FastConnect no cobra por la transferencia de datos (egress), solo el costo del puerto.

## Herramientas Sugeridas Bmind
- **ZDM (Zero Downtime Migration):** Para mover bases de datos Oracle desde EC2/RDS hacia OCI.
- **RackWare / Cloud Endure:** Para migración de volumen a volumen (Lift & Shift) de cargas de trabajo general.
- **Rclone:** Para sincronización masiva de datos entre S3 y OCI Object Storage.
