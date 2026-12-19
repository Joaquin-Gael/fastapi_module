// Contratos de datos que expone la API del backend (server/schemas/*).
// Mantener en sincronía con `server/schemas/base/admin.py`, `logs.py` y `auth.py`.

export interface User {
  id: string;
  name: string;
  email: string;
  active: boolean;
}

export interface CurrentUser extends User {
  scopes: string[];
  groups: string[];
}

// El backend serializa con alias camelCase (serialize_by_alias=True).
export interface TokenResponse {
  accessToken: string;
  tokenType: string;
}

/** Un registro del registry de modelos (`GET /admin/`). */
export interface ModelMember {
  name: string;
  object_name: string;
  table_name: string;
  tag: string;
  admin_url: string;
  fields: string[];
  actions: string[];
}

export interface LogEntry {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: string;
  type: string;
  level: string;
  action: string;
  message: string;
  finalMessage: string;
  [key: string]: unknown;
}

export interface HealthResponse {
  status: string;
}
