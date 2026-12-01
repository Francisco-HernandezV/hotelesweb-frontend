# HotelesWeb · Frontend

Página web de HotelesWeb hecha **solo con HTML, CSS y JavaScript** (sin frameworks ni compilación).
Se conecta a la API `hotelesweb-api`.

Bina 10 · Grupo B · Benilde Méndez Hernández y Francisco Hernández Valdés.

## Páginas

| Página | Para quién | Qué hace |
|---|---|---|
| `index.html` | Todos | Portada: buscar hospedaje o entrar como hotel |
| `catalogo.html`, `hotel.html` | Visitantes | Catálogo de hoteles publicados y ficha de cada hotel |
| `login.html`, `registro.html` | Hoteles | Iniciar sesión o registrar un hotel nuevo |
| `reservaciones.html` | Personal | Lista y calendario; confirmar y cancelar |
| `reservacion.html` | Personal | Registrar o editar una reservación (avisa choques de fechas) |
| `habitaciones.html` | Personal | Estado de cada habitación por noche |
| `informacion.html` | Administrador | Datos del hotel, habitaciones, tarifas y usuarios |

```
css/styles.css     Estilos
js/config.js       URL de la API  ← cámbiela antes de desplegar
js/api.js          Peticiones a la API y sesión
js/store.js        Datos del panel y reglas de fechas
js/layout.js       Menú, ventanas y acciones comunes
js/*.js            Código de cada página
```

## Despliegue en Vercel

1. Despliegue primero la API y copie su URL (por ejemplo `https://hotelesweb-api.vercel.app`).
2. En `js/config.js` cambie `API_PRODUCCION` por esa URL.
3. Cree un repositorio vacío `hotelesweb-frontend` en GitHub y suba esta carpeta:

   ```bash
   cd frontend
   git init
   git add .
   git commit -m "Frontend de HotelesWeb"
   git branch -M main
   git remote add origin https://github.com/Francisco-HernandezV/hotelesweb-frontend.git
   git push -u origin main
   ```

4. Vercel → Add New → Project → importe `hotelesweb-frontend`. Framework Preset: **Other**. Deploy.
5. Copie la URL del frontend y póngala en la variable `ALLOWED_ORIGINS` de la API. Haga Redeploy de la API.

## Probar en su computadora

Abra la carpeta con la extensión **Live Server** de VS Code (se abre en `http://127.0.0.1:5500`).
En `localhost` la página usa la API local `http://localhost:3000` (`npm run dev` en la carpeta de la API).
No abra los archivos con doble clic: el navegador bloquea las peticiones desde `file://`.
