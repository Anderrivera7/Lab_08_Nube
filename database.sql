/*
  TechStore — orden recomendado (MariaDB / MySQL)
  ------------------------------------------------
  1) Importar el volcado real del proyecto desde phpMyAdmin:
     archivo: techstore.sql
  2) Aplicar mejoras profesionales (tiendas, auditoría, columnas seguridad):
     ejecutar desde consola en la carpeta del repo:
       mysql -u TU_USUARIO -p techstore < techstore_upgrade_professional.sql
     (Las sentencias ALTER pueden fallar si ya existen las columnas: elimínelas
     manualmente desde phpMyAdmin y vuelva a ejecutar sólo las que falten.)
  3) Opcional pero recomendado: contraseña admin en bcrypt
       cd backend
       copy .env.example .env    (Windows) y configure DB_* y JWT_SECRET
       node scripts/setDevPassword.js
     Por defecto el script actualiza la contraseña (bcrypt) de admin@tech.com
     (usuario del volcado phpMyAdmin típico).

  Frontend: crear frontend/.env con REACT_APP_API_URL si el API no es localhost:3000
*/
