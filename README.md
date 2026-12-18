# Sistema de Votaciones - API RESTful

API RESTful desarrollada con **Node.js, Express y MySQL** para gestionar un sistema de votaciones, permitiendo registrar votantes y candidatos, emitir votos únicos y consultar estadísticas en tiempo real.

## Requisitos previos

* Node.js (v18 o superior)
* MySQL 8.0 (o Laragon / XAMPP)

## Instalación y ejecución local

1. **Clonar el repositorio:**
   ```bash
   git clone [https://github.com/Dilmap/voting-system-api.git](https://github.com/Dilmap/voting-system-api.git)
   cd voting-system-api
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar la base de datos:**
   Ejecuta el archivo `database.sql` en tu servidor MySQL (por ejemplo desde phpMyAdmin o MySQL Workbench) para crear la base de datos `voting_system` y sus tablas (`voters`, `candidates`, `votes`).

4. **Configurar variables de entorno:**
   Crea un archivo `.env` en la raíz del proyecto con los siguientes valores (Se ajustan según tu entorno local):
   ```env
   PORT=3000
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=voting_system
   ```

5. **Iniciar el servidor:**
   ```bash
   node server.js
   ```
   El servidor correrá en `http://localhost:3000`.

## Reglas de negocio y validaciones implementadas

* Un votante **no** puede ser registrado como candidato y viceversa.
* El correo electrónico del votante es único (`UNIQUE`).
* Cada votante puede emitir **un único voto** (validado en la API y reforzado con `UNIQUE` en `voter_id` en MySQL).
* La emisión de votos usa una **transacción SQL** (`BEGIN`, `COMMIT`, `ROLLBACK`) con bloqueo de fila (`FOR UPDATE`) para actualizar automáticamente `has_voted` del votante e incrementar `votes` del candidato.
* Al eliminar un votante o candidato, la base de datos mantiene la integridad de los conteos y estados.

## Endpoints y ejemplos de uso (`curl`)

### Votantes (`/voters`)
* `POST /voters` - Registrar un votante
  ```bash
  curl -X POST http://localhost:3000/voters 
    -H "Content-Type: application/json" 
    -d '{"name": "Laura Gómez", "email": "laura@correo.com"}'
  ```
* `GET /voters` - Listar todos los votantes
* `GET /voters/{id}` - Obtener un votante por ID
* `DELETE /voters/{id}` - Eliminar un votante

### Candidatos (`/candidates`)
* `POST /candidates` - Registrar un candidato
  ```bash
  curl -X POST http://localhost:3000/candidates \
    -H "Content-Type: application/json" \
    -d '{"name": "Ana Torres", "party": "Partido Futuro"}'
  ```
* `GET /candidates` - Listar todos los candidatos
* `GET /candidates/{id}` - Obtener un candidato por ID
* `DELETE /candidates/{id}` - Eliminar un candidato

### Votos (`/votes`)
* `POST /votes` - Emitir un voto
  ```bash
  curl -X POST http://localhost:3000/votes \
    -H "Content-Type: application/json" \
    -d '{"voter_id": 1, "candidate_id": 1}'
  ```
* `GET /votes` - Obtener todos los votos emitidos
* `GET /votes/statistics` - Obtener estadísticas de la votación (total de votos, porcentaje por candidato y total de votantes que han votado)

## Captura de estadísticas

![Estadísticas de votación](screenshots/statistics.png)
