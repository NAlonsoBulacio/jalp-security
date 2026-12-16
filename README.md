# JALP Security

Sitio web de JALP Security (Rosario). Next.js 16 y React 19, todas las páginas se generan de forma estática.

Páginas: `/`, `/servicios`, `/servicios/alarmas`, `/equipos`, `/equipos/[id]`, `/contacto`, `/nosotros`, `/preguntas-frecuentes` y la landing para anuncios `/alarmas-para-casa`.

## Desarrollo local

Requiere Node 20.9 o superior.

```powershell
npm ci
```

```powershell
npm run dev
```

La web queda en http://localhost:3000.

## Despliegue

En Vercel: importar este repositorio y desplegar. No hace falta configuración ni variables de entorno.

En un servidor propio con Node:

```powershell
npm ci
```

```powershell
npm run build
```

```powershell
npm start
```

## Contenido

- Datos de contacto, menú, productos, servicios y preguntas frecuentes: `app/content.ts`.
- Los formularios y el carrito no envían nada a un servidor: abren un borrador en la aplicación de correo de quien visita la web.
