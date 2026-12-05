/**
 * Shared types for the LLM reviewer pipeline.
 * All adapters must conform to these contracts.
 */

export type CapacidadesModelo = {
  texto: boolean;
  vision: boolean;
  contexto_largo: boolean; // > 32k tokens
};

export type PuntajeCriterio = {
  criterio_id: string;
  nivel: 1 | 2 | 3 | 4;
  puntaje_calculado: number;
  peso: number;
  evidencias: string[];
};

export type RetroalimentacionCriterio = {
  criterio_id: string;
  nivel: 1 | 2 | 3 | 4;
  evidencia_encontrada: string;
  evidencia_faltante: string;
  pregunta_guia: string;
  referencia: string;
  accion_sugerida: string;
  patron_iteracion: string | null;
};

export type SalidaRevisor = {
  modelo_proyecto: "web" | "grafico";
  proveedor_ia: string;
  modelo_ia: string;
  puntajes: PuntajeCriterio[];
  retroalimentacion: RetroalimentacionCriterio[];
  observaciones_generales: string;
};

export type ContextoEntrega = {
  modelo_proyecto: "web" | "grafico";
  // Web
  archivos_codigo?: Array<{ ruta: string; contenido: string }>;
  preview_url?: string;
  hallazgos_deterministas?: HallazgoDeterminista[];
  // Shared
  documentos_proceso?: Array<{ nombre: string; contenido: string }>;
  iteracion_anterior?: SalidaRevisor | null;
};

export type HallazgoDeterminista = {
  origen: "axe" | "lighthouse" | "linter" | "secretos";
  severidad: "critico" | "alto" | "medio" | "bajo";
  detalle: string;
  archivo?: string;
  linea?: number;
};

export type ConfiguracionIA = {
  proveedor: string;
  modelo: string;
  api_key: string;          // decrypted at call time, never persisted in this form
  endpoint?: string;        // for local/custom providers
  capacidades: CapacidadesModelo;
};

/** Interface all LLM adapters must implement. */
export interface RevisorSemantico {
  verificarConectividad(config: Omit<ConfiguracionIA, "api_key"> & { api_key: string }): Promise<CapacidadesModelo>;
  revisar(
    prompt_sistema: string,
    contexto: ContextoEntrega,
    rubrica_json: object,
    ejemplos_ancla: object[],
    config: ConfiguracionIA
  ): Promise<SalidaRevisor>;
  estimarTokens(prompt: string): number;
}
