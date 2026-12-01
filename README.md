# 🏎️ Neumático Rojo

**La Fórmula 1, vuelta a vuelta y dato a dato.**

Plataforma web de resultados y estadísticas de Fórmula 1. Un proyecto personal desarrollado para consultar calendarios, clasificaciones, resultados e información de pilotos y escuderías desde un solo lugar.

### 🌐 Visitar la web

**[Neumático Rojo](https://neumaticorojo.com/)**

La plataforma es de acceso público para consultar estadísticas y resultados. El registro de usuarios está disponible únicamente mediante código de invitación.

### 🏁 Funcionalidades

- Calendario de Grandes Premios y sesiones.
- Resultados de carreras, clasificaciones, sprints y prácticas libres.
- Clasificaciones de pilotos y constructores.
- Estadísticas de temporadas desde 2020.
- Cuentas de usuario con pilotos y escuderías favoritos.
- Diseño adaptable con modos claro y oscuro, PWA y buscador global.
- Recordatorios por correo y Telegram, recuperación de contraseña y verificación de correo.
- Comparativas históricas, estado de datos y panel de diagnóstico administrativo.

### 🛠️ Tecnologías

**Frontend:** React, Vite, JavaScript y Tailwind CSS.

**Backend:** Node.js y Express.

**Base de datos:** MySQL.

**APIs:** Jolpica F1 API y OpenF1.

**Despliegue:** Railway.

### 🚧 Estado del proyecto

**En producción.** El desarrollo y las pruebas se realizan en `beta`; `main` despliega la versión estable en Railway.

### Desarrollo y pruebas

Desde la raíz: `npm ci --prefix backend`, `npm ci --prefix frontend`. En terminales separadas: `npm run dev --prefix backend` (3001), `npm run dev --prefix frontend` (5173). Configurar un `.env` local en backend, no subirlo a Git.

Pruebas: `npm test --prefix backend`, `node --test frontend/src/utils/*.test.js` (Node 22), `npm run lint --prefix frontend` y `npm run build --prefix frontend`. Las mismas verificaciones se ejecutan en GitHub Actions.

Base local: `neumaticorojo`; Railway: `railway`. Consultar [backend/leeme.md](backend/leeme.md) y [migraciones](backend/sql/migraciones/README.md).

### 👨‍💻 Desarrollador

**Fabricio Ponce**

[GitHub](https://github.com/FabriP11) · [LinkedIn](https://www.linkedin.com/in/fabrip11/) · [Instagram](https://www.instagram.com/fabriponce/)

---

*Proyecto personal e independiente, no afiliado oficialmente a Fórmula 1, FIA ni a sus equipos.*
