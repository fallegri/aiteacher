# Rúbrica enriquecida y guía de mejora del sistema de evaluación

> Documento complementario a SPEC-001 v1.0  
> Basado en síntesis de literatura académica (2023–2025) sobre evaluación formativa con IA  
> Aplica a: secciones 6, 7 y 8 del SPEC

---

## 1. Por qué revisar la rúbrica base

La rúbrica definida en la sección 7.1 del SPEC cubre bien las dimensiones técnicas del proyecto front end. Sin embargo, la literatura revisada señala dos limitaciones recurrentes en sistemas análogos:

1. **Criterios ambiguos producen puntajes inestables.** La variabilidad entre evaluadores aumenta cuando los descriptores no son observables. En sistemas con un solo calificador (como el revisor LLM), la ausencia de descriptores por nivel hace que el mismo criterio reciba puntajes distintos en iteraciones sucesivas del mismo trabajo (Jonsson & Svingby, 2007; Moskal & Leydens, 2000, citados en Amén Mora et al., 2025).

2. **Las rúbricas holísticas reducen la utilidad formativa.** Un puntaje global por dimensión informa poco al estudiante sobre qué corregir. Las rúbricas analíticas con niveles de desempeño descriptos por criterio aumentan la autorregulación porque el estudiante puede identificar brechas específicas (Nicol & Macfarlane-Dick, 2006; Carless & Boud, 2018, citados en Amén Mora et al., 2025).

Las mejoras propuestas en este documento no cambian los pesos ni el umbral del SPEC; añaden descriptores de nivel, ajustan las compuertas, y formalizan mecanismos de mejora continua respaldados por evidencia.

---

## 2. Escala de desempeño por criterio (reemplaza puntaje libre)

En lugar de que el revisor asigne un puntaje libre de 0 a N, cada criterio usa una **escala de cuatro niveles**. Esto reduce la aleatoriedad de salida del LLM, mejora la fiabilidad entre iteraciones y es consistente con la práctica documentada (Amén Mora et al., ALCON 2025: escala 1–4 con justificación por criterio, latencia de retroalimentación < 2 minutos, reducción del 96–98 % del tiempo docente).

| Nivel | Rótulo | Descripción general |
|:---:|---|---|
| 4 | Destacado | Supera el criterio con evidencia sólida y justificada. |
| 3 | Satisfactorio | Cumple el criterio con evidencia suficiente. |
| 2 | En desarrollo | Cumple parcialmente; hay evidencia pero incompleta o débil. |
| 1 | Insuficiente | No hay evidencia verificable del criterio. |

**Conversión a puntaje numérico:** `puntaje_criterio = (nivel - 1) / 3 × peso_criterio`

Esto preserva la aritmética de pesos del SPEC (suma 100) sin cambiar el umbral de 85.

---

## 3. Rúbrica analítica con descriptores de nivel

A continuación se expanden los criterios base del SPEC con descriptores observables para cada nivel. El docente puede editar los descriptores mediante el editor de rúbricas; lo que no puede cambiar son los pesos totales por dimensión (restricción del SPEC, sección 7.3).

### 3.1 Investigación con cliente real (peso 15)

**Criterio INV-01 — Entrevistas con usuarios reales (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Mínimo 5 entrevistas documentadas, distintos perfiles de usuario, con guión registrado y análisis de hallazgos sintetizado. |
| 3 | Mínimo 3 entrevistas documentadas con análisis básico de hallazgos. |
| 2 | Menos de 3 entrevistas o sin análisis; solo registros crudos. |
| 1 | Sin evidencia de contacto real con usuarios. |

**Criterio INV-02 — Distinción buyer / user (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Buyer y user identificados con perfiles diferenciados, necesidades distintas y flujos propios en el mapa de recorrido. |
| 3 | Buyer y user nombrados y diferenciados, aunque con alguna superposición en flujos. |
| 2 | Mencionados pero tratados de forma intercambiable o sin evidencia visual de distinción. |
| 1 | Sin distinción explícita entre ambos. |

**Criterio INV-03 — Validación del cliente (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Validación documentada en dos o más momentos del proyecto; firma o mensaje del cliente registrado. |
| 3 | Al menos una instancia de validación con el cliente registrada en bitácora o documento adjunto. |
| 2 | Validación referenciada pero sin evidencia adjunta verificable. |
| 1 | Sin evidencia de validación del cliente. |

---

### 3.2 CX y mapa de recorrido (peso 10)

**Criterio CX-01 — Mapa de recorrido completo (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Mapa con fases, puntos de contacto, emociones, oportunidades y al menos un pain point validado por entrevistas. |
| 3 | Mapa con fases y puntos de contacto; emociones presentes aunque no todas respaldadas por datos. |
| 2 | Mapa incompleto: faltan fases, puntos de contacto o emociones. |
| 1 | Sin mapa de recorrido o solo mapa genérico no vinculado al cliente real. |

**Criterio CX-02 — Alineación entre investigación y decisiones de diseño (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Cada decisión de diseño relevante cita un hallazgo de investigación o una necesidad del mapa de recorrido. |
| 3 | La mayoría de las decisiones de diseño tiene justificación en la investigación. |
| 2 | Algunas decisiones justificadas; otras sin vínculo explícito. |
| 1 | Diseño sin relación documentada con la investigación. |

---

### 3.3 Arquitectura de la información (peso 15)

**Criterio AI-01 — Estructura jerárquica y navegación (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Sitemap o árbol de contenido completo, consistente con la navegación implementada y justificado con principios de AI (p. ej. card sorting o tree testing referenciados). |
| 3 | Sitemap presente y alineado con la navegación; sin justificación explícita del método. |
| 2 | Sitemap parcial o con inconsistencias respecto a la navegación real. |
| 1 | Sin sitemap ni estructura documentada. |

**Criterio AI-02 — Contrato de datos (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | OpenAPI o JSON Schema que cubre todos los estados de la aplicación (normal, vacío, error, carga). |
| 3 | Contrato de datos presente; cubre el flujo principal pero faltan estados secundarios. |
| 2 | Contrato de datos incompleto o solo para un subconjunto de endpoints. |
| 1 | Sin contrato de datos. |

**Criterio AI-03 — Justificación de decisiones de AI (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Dos o más decisiones de AI documentadas con alternativas consideradas, criterio de selección y referencia bibliográfica. |
| 3 | Al menos una decisión de AI documentada con justificación. |
| 2 | Decisiones tomadas pero sin justificación explícita. |
| 1 | Sin documentación de decisiones de AI. |

---

### 3.4 UX/UI — incluye estados de inventario y error (peso 20)

**Criterio UX-01 — Consistencia visual y sistema de diseño (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Sistema de diseño documentado (tokens, componentes, guía de estilos); consistencia verificable en todo el prototipo o implementación. |
| 3 | Guía de estilos básica aplicada de forma consistente en las pantallas principales. |
| 2 | Algunos componentes reutilizados, pero con inconsistencias de color, tipografía o espaciado. |
| 1 | Sin sistema de diseño; apariencia ad hoc por pantalla. |

**Criterio UX-02 — Estados de UI completos (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Todas las pantallas principales muestran estado normal, vacío, carga y error con microcopy útil. |
| 3 | La mayoría de pantallas principales cuentan con al menos tres de los cuatro estados. |
| 2 | Solo el estado normal está presente en la mayoría de pantallas. |
| 1 | Sin estados alternativos documentados o implementados. |

**Criterio UX-03 — Usabilidad y flujos (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Flujos principales completables sin instrucción, con retroalimentación inmediata en cada acción; al menos una iteración de prueba de usabilidad documentada. |
| 3 | Flujos principales coherentes; retroalimentación visual presente en la mayoría de acciones. |
| 2 | Flujos con pasos confusos o sin retroalimentación en algunas acciones clave. |
| 1 | Flujos incompletos o sin retroalimentación al usuario. |

**Criterio UX-04 — Prototipo / implementación fiel al diseño (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Implementación coincide con el diseño en layout, componentes y comportamiento; desviaciones documentadas con justificación. |
| 3 | Implementación mayormente fiel; desviaciones menores sin impacto en la experiencia. |
| 2 | Desviaciones notables entre diseño e implementación sin justificación. |
| 1 | Implementación sin relación verificable con el diseño presentado. |

---

### 3.5 Accesibilidad (peso 15)

**Criterio A11Y-01 — Ausencia de errores críticos axe-core (peso 5) — Determinista**

Este criterio lo resuelve axe-core automáticamente. El revisor LLM no puntúa este criterio; registra el resultado del verificador.

| Nivel | Descriptor |
|:---:|---|
| 4 | 0 errores críticos y 0 errores serios (axe-core WCAG 2.2 AA). |
| 3 | 0 errores críticos; hasta 2 errores serios con workaround documentado. |
| 2 | 0 errores críticos; más de 2 errores serios o errores moderados sin documentar. |
| 1 | 1 o más errores críticos. → **Activa compuerta eliminatoria.** |

**Criterio A11Y-02 — Navegación por teclado (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Todos los flujos principales completables solo con teclado; foco visible en todo momento; sin trampas de foco. |
| 3 | Flujos principales completables por teclado; foco visible aunque inconsistente en algunos componentes. |
| 2 | Flujos parcialmente navegables; algunas trampas de foco o componentes no alcanzables. |
| 1 | Navegación por teclado no funcional o sin indicador de foco. |

**Criterio A11Y-03 — Etiquetas, contraste y textos alternativos (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Todos los formularios con etiquetas asociadas; imágenes con alt descriptivo; contraste ≥ 4.5:1 en texto normal y ≥ 3:1 en texto grande. |
| 3 | La mayoría de formularios e imágenes cumplen; hasta 2 excepciones menores documentadas. |
| 2 | Varios formularios sin etiqueta o imágenes sin alt; contraste irregular. |
| 1 | Formularios sin etiquetas sistémicamente; imágenes decorativas sin `alt=""`; contraste insuficiente generalizado. |

---

### 3.6 Implementación front end (peso 15)

**Criterio IMP-01 — Calidad de código (linter) (peso 5) — Determinista**

El linter lo resuelve automáticamente. El revisor LLM registra el resultado.

| Nivel | Descriptor |
|:---:|---|
| 4 | 0 errores de linter; máximo 5 warnings; convenciones de nomenclatura consistentes. |
| 3 | 0 errores; hasta 15 warnings; sin mezcla de convenciones. |
| 2 | Hasta 5 errores de linter o más de 15 warnings. |
| 1 | Más de 5 errores de linter o linter no configurado. |

**Criterio IMP-02 — Rendimiento Lighthouse (peso 5) — Determinista**

| Nivel | Descriptor |
|:---:|---|
| 4 | Score Lighthouse Performance ≥ 90 en mobile. |
| 3 | Score ≥ 75 en mobile. |
| 2 | Score ≥ 50 en mobile. |
| 1 | Score < 50 en mobile o Lighthouse no ejecutable sobre el preview. |

**Criterio IMP-03 — Estructura de carpetas y organización del código (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Estructura de carpetas declarada por la materia respetada; componentes reutilizables separados de páginas; sin código muerto ni archivos temporales. |
| 3 | Estructura mayormente respetada; algunos archivos fuera de lugar sin impacto funcional. |
| 2 | Estructura parcialmente respetada; archivos mezclados o convenciones inconsistentes. |
| 1 | Sin estructura definida; código en un solo directorio o estructura arbitraria. |

---

### 3.7 Defensa y justificación (peso 10)

**Criterio DEF-01 — Coherencia entre documento y producto (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Cada sección del documento de proceso tiene correspondencia verificable con artefactos en el repositorio o en el preview. |
| 3 | La mayoría de secciones tienen correspondencia; hasta 2 discrepancias menores. |
| 2 | Varias discrepancias entre lo documentado y lo entregado. |
| 1 | El documento no refleja el producto entregado. |

**Criterio DEF-02 — Justificación de decisiones clave (peso 5)**

| Nivel | Descriptor |
|:---:|---|
| 4 | Mínimo 3 decisiones de diseño o técnicas justificadas con argumentos que referencian principios, bibliografía o datos de usuario. |
| 3 | Al menos 2 decisiones justificadas con argumentos fundamentados. |
| 2 | Decisiones presentes pero con justificaciones superficiales ("se escogió porque se ve mejor"). |
| 1 | Sin justificación de decisiones. |

---

## 4. Compuertas revisadas

Las compuertas del SPEC son correctas. Se precisan dos y se añade una nueva respaldada por literatura.

### Compuertas del SPEC que se mantienen sin cambio
- Sin errores críticos de accesibilidad (axe-core).
- Investigación con mínimo de entrevistas reales.
- Distinción explícita buyer/user.
- Estados de error y vacío en pantallas principales.
- Contrato de datos existente.
- Justificación de al menos una decisión de AI.
- Validación del cliente registrada.

### Precisión en compuerta de accesibilidad
El SPEC dice "sin errores críticos". Se precisa: **el criterio A11Y-01 nivel 1 activa la compuerta**, es decir, 1 o más errores críticos según axe-core bloquean la aprobación. Los errores "serios" no activan la compuerta pero generan retroalimentación socrática.

### Nueva compuerta — Coherencia documento/producto
Respaldada por Ruiz Muñoz et al. (2024) y Arellano et al. (2024), que identifican la desconexión entre documentación declarada y producto real como uno de los principales indicadores de calidad en acreditación universitaria.

**Compuerta COH-01:** Si el criterio DEF-01 recibe nivel 1 (el documento no refleja el producto), la revisión no aprueba aunque el puntaje total supere el umbral.

Justificación: un grupo puede alcanzar 85 puntos con un documento desconectado del código. Esta compuerta obliga a que haya coherencia verificable entre artefactos.

---

## 5. Protocolo de retroalimentación socrática enriquecido

La sección 6.4 del SPEC define los cuatro campos de retroalimentación por criterio débil. La literatura identifica tres condiciones para que esa retroalimentación sea pedagógicamente efectiva: oportunidad, especificidad y consistencia (Hattie & Timperley, 2007; Shute, 2008, citados en Amén Mora et al., ALCON 2025).

Se propone añadir un quinto campo y ajustar el umbral de activación:

### Umbral de activación
El SPEC activa retroalimentación socrática cuando el puntaje del criterio es menor al 80 % de su peso. Con la escala de 4 niveles, esto equivale a **nivel 1 o nivel 2** (nivel 3 = 66.7 %, nivel 4 = 100 %). Se recomienda **activar en nivel 1 y nivel 2**, lo que corresponde a < 67 % del peso del criterio.

### Campos de retroalimentación (esquema extendido)

```json
{
  "criterio_id": "ux-02",
  "nivel": 2,
  "puntaje": 3.33,
  "peso": 5,
  "evidencia_encontrada": "Se encontró estado normal en las pantallas de listado y detalle.",
  "evidencia_faltante": "No se encontró estado vacío en la pantalla de búsqueda sin resultados ni estado de error en el formulario de contacto.",
  "pregunta_guia": "¿Qué debería ver el usuario si su búsqueda no devuelve resultados? ¿Cómo le comunicas que algo salió mal sin culparlo?",
  "referencia": "Libro de referencia de la materia, capítulo de estados de UI; Nielsen Norman Group: 'Error Message Guidelines'.",
  "accion_sugerida": "Agrega un componente de estado vacío en la vista de resultados de búsqueda y un mensaje de error con acción de recuperación en el formulario.",
  "patron_iteracion": "En la revisión anterior tampoco existían estos estados. El problema persiste sin cambio."
}
```

**Campo nuevo: `patron_iteracion`** — indica si el mismo criterio falló en revisiones anteriores del grupo, sin entregar la solución. Respaldado por Luckin & Cukurova (2022, citados en Avalos Guijarro, 2024): el seguimiento longitudinal de patrones de error aumenta la retención estudiantil un 15 % y la satisfacción con la retroalimentación un 22 %.

---

## 6. Mecanismo de calibración y auditoría del revisor

Los documentos revisados señalan de forma consistente que los LLMs pueden reproducir sesgos y producir salidas inestables sin controles de calibración (Bender et al., 2021; Ji et al., 2023, citados en Amén Mora et al., ALCON 2025). La literatura recomienda: (a) validar salidas estructuralmente, (b) auditar por muestreo, (c) documentar metadatos de modelo y versión de prompt.

El SPEC ya cubre (a) y (c). Se propone añadir:

### 6.1 Calibración por rúbrica (tarea del docente)
Antes de la primera revisión de cada materia, el docente carga **2 a 4 ejemplos ancla** (*anchor papers*): trabajos representativos con puntaje esperado por criterio. El revisor los recibe en el prompt de sistema como ejemplos de referencia.

Esto reduce la variabilidad inter-iteración del LLM, práctica documentada como la más efectiva para aumentar fiabilidad entre evaluadores (Jonsson & Svingby, 2007).

Cambios al SPEC:
- Añadir campo `ejemplos_ancla` al esquema de rúbrica (sección 7.3).
- El editor de rúbricas (sección 9) incluye carga de ejemplos ancla con su nivel esperado por criterio.

### 6.2 Auditoría por muestreo (tarea del sistema)
Una vez por semana, el sistema selecciona aleatoriamente 5 % de las revisiones completadas y las marca como `pendiente_auditoría`. El docente las revisa y registra acuerdo o discrepancia con el nivel asignado.

El registro de acuerdos y discrepancias alimenta un indicador de **consistencia del revisor** visible en el panel de materia. Si la tasa de acuerdo cae por debajo del 70 % en un periodo, el sistema genera una alerta al docente.

Este mecanismo responde directamente a la limitación identificada por Mora Zambrano (2025): la variabilidad del 40 % en precisión de sistemas automatizados en educación superior y la resistencia docente derivada de la baja confianza en los resultados (solo 32 % de docentes confía plenamente).

### 6.3 Versionado de prompt
El SPEC ya registra `prompt_version` por revisión. Se añade: cuando el docente publica una nueva versión de rúbrica, el sistema genera automáticamente una nueva versión de prompt y la registra. Los ejemplos ancla migran a la nueva versión solo si el docente los aprueba explícitamente.

---

## 7. Indicadores de progreso enriquecidos (panel del docente)

El panel de materia del SPEC (sección 9) muestra puntaje actual, iteraciones y compuertas pendientes. Se propone añadir:

| Indicador nuevo | Qué muestra | Respaldo |
|---|---|---|
| **Tendencia por criterio** | Gráfico de nivel (1–4) por criterio a lo largo de las iteraciones del grupo. | Permite al docente detectar criterios que no mejoran tras múltiples revisiones. |
| **Distribución de niveles por dimensión** | Heatmap de niveles por grupo × dimensión. | Identifica si toda la clase tiene el mismo criterio débil (problema de instrucción vs. problema de grupo). |
| **Consistencia del revisor** | Porcentaje de acuerdo en auditorías de la semana. | Alerta si el revisor se está comportando de forma inconsistente. |
| **Patrón de iteración** | Cuántos grupos tienen el mismo criterio fallando 3 o más revisiones seguidas. | Señal de que el criterio o su descriptor necesita revisión. |

Respaldo: Anderson et al. (2023, citados en Ruiz Muñoz et al., 2024) demuestran que los sistemas de IA que predicen tendencias en indicadores de calidad permiten intervenciones proactivas con 85 % de precisión; Wilson & García (2023) reportan que la automatización de registros de calidad mejora la accesibilidad de la información para decisiones institucionales.

---

## 8. Recomendaciones de implementación priorizadas

Estas recomendaciones se ordenan por impacto esperado en la calidad formativa según la literatura, de mayor a menor.

### Prioridad 1 — Descriptores de nivel en todos los criterios
**Qué hacer:** reemplazar el puntaje libre del revisor por la escala 1–4 con los descriptores de la sección 3 de este documento.  
**Por qué primero:** es el cambio con mayor efecto sobre la consistencia y la utilidad formativa de la retroalimentación. Reduce la variabilidad sin requerir cambios de infraestructura.  
**Dónde en el SPEC:** sección 7.3 (esquema de rúbrica) y sección 8.3 (esquema de salida del revisor: reemplazar `puntaje` libre por `nivel` 1–4 más `puntaje_calculado`).

### Prioridad 2 — Campo `patron_iteracion` en la retroalimentación
**Qué hacer:** el revisor compara el nivel actual con el nivel de la revisión anterior del mismo grupo para el mismo criterio y lo registra.  
**Por qué segundo:** tiene impacto directo en la retención y la satisfacción estudiantil, y es un cambio pequeño de lógica.  
**Dónde en el SPEC:** sección 8.3 (esquema de salida) y sección 6.4 (campos de retroalimentación socrática).

### Prioridad 3 — Ejemplos ancla
**Qué hacer:** añadir soporte para cargar ejemplos ancla en el editor de rúbricas e inyectarlos en el prompt del revisor.  
**Por qué tercero:** requiere trabajo de UI y de prompt engineering, pero es el mecanismo más efectivo para estabilizar el comportamiento del LLM entre revisiones.  
**Dónde en el SPEC:** sección 7.3 (esquema de rúbrica), sección 9 (editor), sección 6.3 (principios del revisor).

### Prioridad 4 — Compuerta de coherencia documento/producto
**Qué hacer:** implementar compuerta COH-01 según sección 4 de este documento.  
**Por qué cuarto:** requiere que el revisor evalúe coherencia cruzada entre artefactos, lo que añade complejidad al prompt.  
**Dónde en el SPEC:** sección 7.2 (compuertas base).

### Prioridad 5 — Mecanismo de auditoría por muestreo
**Qué hacer:** selección semanal del 5 % de revisiones para revisión docente y cálculo del indicador de consistencia.  
**Por qué último:** requiere trabajo de UI en el panel y un flujo de aprobación adicional, pero cierra el ciclo de mejora continua del sistema.  
**Dónde en el SPEC:** sección 9 (panel del docente) y sección 10 (modelo de datos: tabla `auditorias_revisor`).

---

## 9. Cambios al esquema de rúbrica (sección 7.3 del SPEC)

```json
{
  "materia_id": "uuid",
  "version": 4,
  "umbral": 85,
  "escala_niveles": {
    "4": "Destacado",
    "3": "Satisfactorio",
    "2": "En desarrollo",
    "1": "Insuficiente"
  },
  "dimensiones": [
    {
      "id": "investigacion",
      "nombre": "Investigación con cliente real",
      "peso": 15,
      "tipo": "semantica",
      "criterios": [
        {
          "id": "inv-01",
          "descripcion": "Entrevistas con usuarios reales",
          "peso": 5,
          "bibliografia": ["..."],
          "descriptores": {
            "4": "Mínimo 5 entrevistas documentadas, distintos perfiles, con guión y análisis.",
            "3": "Mínimo 3 entrevistas documentadas con análisis básico.",
            "2": "Menos de 3 entrevistas o sin análisis.",
            "1": "Sin evidencia de contacto real con usuarios."
          }
        }
      ],
      "ejemplos_ancla": [
        {
          "descripcion": "Proyecto ciclo II-2024 grupo 3 — referencia de nivel 3 en INV-01",
          "artefacto_url": "...",
          "niveles_esperados": { "inv-01": 3, "inv-02": 3, "inv-03": 2 }
        }
      ]
    }
  ],
  "compuertas": [
    { "id": "a11y-critica", "descripcion": "Sin errores críticos axe-core", "verificador": "axe", "regla": "critical == 0" },
    { "id": "coh-documento-producto", "descripcion": "Coherencia entre documento y producto", "verificador": "semantico", "regla": "def-01.nivel > 1" }
  ],
  "bibliografia_global": ["..."]
}
```

---

## 10. Cambios al esquema de salida del revisor (sección 8.3 del SPEC)

```json
{
  "puntajes": [
    {
      "criterio_id": "inv-01",
      "nivel": 3,
      "puntaje_calculado": 3.33,
      "peso": 5,
      "evidencias": ["docs/investigacion/entrevistas.md:12"]
    }
  ],
  "retroalimentacion": [
    {
      "criterio_id": "ux-02",
      "nivel": 2,
      "evidencia_encontrada": "...",
      "evidencia_faltante": "...",
      "pregunta_guia": "...",
      "referencia": "...",
      "accion_sugerida": "...",
      "patron_iteracion": "Este criterio recibió nivel 2 también en la revisión anterior (rev-id: xxx). El problema persiste sin cambio."
    }
  ],
  "observaciones_generales": "..."
}
```

---

## Fuentes consultadas

| Referencia abreviada | Documento completo |
|---|---|
| Amén Mora et al., ALCON 2025 (vol. 5 núm. 2) | *Evaluación formativa con inteligencia artificial en contextos educativos*. Revista ALCON, Vol. 5, Núm. 2, 2025. |
| Amén Mora et al., ALCON 2025 (vol. 5 núm. 4) | *Evaluación formativa automatizada con IA en Educación Superior*. Revista ALCON, Vol. 5, Núm. 4, 2025. |
| Mora Zambrano, 2025 | *Evaluación automatizada mediante IA: impacto en la objetividad y eficiencia docente*. Ingenio Global, Vol. 4, Núm. 1, 2025. |
| Ruiz Muñoz et al., 2024 | *Evaluación y acreditación universitaria: Integración de la IA en los sistemas de calidad*. Revista Social Fronteriza, 4(6), 2024. |
| Avalos Guijarro, 2024 | *Impacto de la inteligencia artificial en la evaluación y retroalimentación educativa*. Retos para la Investigación, Vol. 3, Núm. 1, 2024. |
| Jardón et al., 2024 | *Impacto de la IA en la educación superior: percepciones de alumnos y profesores*. Reincisol, 3(6), 2024. |
| Martínez-Comesaña et al., 2023 | *Impacto de la IA en los métodos de evaluación en primaria y secundaria: revisión sistemática*. Revista de Psicodidáctica, 28, 2023. |
| Hernández-León & Rodríguez-Conde, 2024 | *Inteligencia artificial aplicada a la educación y la evaluación en la Universidad*. RED, Núm. 78, Vol. 24, 2024. |
| Arellano et al., 2024 | *Transformación educativa en la universidad: implementación de TIC e IA para fortalecer la enseñanza y el proceso evaluativo*. Revista Social Fronteriza, 4(5), 2024. |
