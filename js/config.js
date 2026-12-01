/* =========================================================
   config.js — Dirección de la API
   Cambie API_PRODUCCION por la URL de su proyecto backend en Vercel.
   ========================================================= */
const API_PRODUCCION = "https://hotelesweb-api.vercel.app";
const API_LOCAL = "http://localhost:3000";

const API_URL = ["localhost", "127.0.0.1"].includes(location.hostname) ? API_LOCAL : API_PRODUCCION;
