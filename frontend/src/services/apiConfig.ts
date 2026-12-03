// frontend/src/services/apiConfig.ts
//
// URLs das APIs. Prioridade: variável de ambiente do build (VITE_*) e, na
// falta dela, o endereço de produção ou o de desenvolvimento local.
// Antes, em produção a URL do Node ficava fixa no código (ignorando a
// variável) e a do Python caía para localhost se a variável faltasse.

const PRODUCTION_NODE_API = "https://atlascapital-node-api.onrender.com/api";
const PRODUCTION_PYTHON_API = "https://atlascapital-python-api.onrender.com/api";

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

export const API_BASE_URL = stripTrailingSlash(
  import.meta.env.VITE_NODE_API_URL || (import.meta.env.PROD ? PRODUCTION_NODE_API : "http://localhost:5000/api"),
);

export const PYTHON_API_URL = stripTrailingSlash(
  import.meta.env.VITE_PYTHON_API_URL || (import.meta.env.PROD ? PRODUCTION_PYTHON_API : "http://localhost:8000/api"),
);

/** Logo oficial (hospedada externamente; ver relatório para recomendação de self-hosting). */
export const BRAND_LOGO_URL = "https://i.postimg.cc/yWq9jFRD/Atlas-Capital.jpg";
export const REPOSITORY_URL = "https://github.com/FelipeFreitasRossi/AtlasCapital";
