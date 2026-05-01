# Aerolínea Caribe

Aplicación web funcional para una aerolínea, creada con React, Vite y Supabase.

## Funciones

- Clientes se registran e inician sesión.
- Clientes buscan vuelos por origen, destino y fecha.
- Clientes reservan, cancelan y ven solo sus reservas.
- Administradores crean, editan y eliminan vuelos.
- Administradores ven todas las reservas.
- Administradores gestionan usuarios: crear clientes/admins, editar roles y eliminar usuarios en modo local.
- Control de asientos disponibles, precios, horarios y capacidad.

## Probar rápido

```bash
npm install
npm run dev
```

Abre `http://127.0.0.1:5173/`.

## Admin inicial local

Si no conectas Supabase, la app usa almacenamiento local del navegador.

- Correo: `admin@aerolinea.com`
- Contraseña: `Admin123`

Los clientes se crean desde **Crear cuenta**. El admin puede agregar más administradores desde el panel **Nuevo usuario**.

## Conectar Supabase

1. Ejecuta `supabase_aerolinea.sql` en Supabase SQL Editor.
2. Copia `.env.example` a `.env`.
3. Agrega:

```bash
VITE_SUPABASE_URL=tu_url
VITE_SUPABASE_ANON_KEY=tu_anon_key
```

4. Ejecuta `npm run dev`.

## Administrador en Supabase

Primero crea un usuario en Auth. Luego cambia su perfil:

```sql
update public.perfiles
set rol = 'admin'
where id = 'ID_DEL_USUARIO';
```
