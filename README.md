# CalisFlow — Calistenia Inteligente en Casa (PWA)

Aplicación web progresiva (PWA) para entrenar calistenia en casa sin máquinas, adaptada a tus datos físicos, recuperación, molestias articulares y objetos disponibles en tu hogar.

## Características principales

- **Evaluación inicial personalizada (6 pasos):** objetivo, nivel, datos físicos (IMC, calorías, proteína y agua diaria), actividad, sueño, hábitos, lesiones y equipamiento doméstico (suelo, silla, pared, toalla/mochila, mesa, barra, bandas).
- **Dashboard Informativo (Resumen):** pulso diario de entrenamiento, anillo de hidratación, recuperación/nutrición, progreso del programa de 4 semanas, balance muscular semanal, constancia de 28 días e insights dinámicos del entrenador.
- **Formatos de entrenamiento:** **Híbrido** (ejercicio principal en escalera + resto clásico), **Escalera (*Ladder*)** con peldaños progresivos y micro-descansos, o **Clásico**.
- **Entrenamiento guiado autónomo (Obsidian Focus Mode):** temporizador de comienzo, ejecución y descanso encadenados sin pulsar siguiente, guía por voz en español (`Web Speech API`), metrónomo de tempo opcional, calentamiento articular y vuelta a la calma con GIFs reales, Screen Wake Lock y calibración post-sesión (RPE).
- **Progresión / regresión en 1 clic:** botones *Más fácil*, *Más difícil* y reemplazo visual sin duplicar ejercicios del día.
- **Hidratación dividida con notificaciones:** cálculo automático según tu perfil dividido en tomas horarias (ej. `300 cc`), notificaciones PWA/navegador, avisos in-app y exportación de alarmas `.ics`.
- **Progreso y portabilidad:** seguimiento de peso con gráfica SVG, historial de sesiones, calendario `.ics` y respaldo Exportar/Importar `.json`.
- **PWA instalable y offline:** manifest, iconos adaptativos, Service Worker con caché de App Shell y GIFs, y catálogo base offline.

## Stack

- React 19 + TypeScript + Vite 6
- Tailwind CSS v4 + Lucide React
- Vitest + Testing Library

## Scripts

```bash
npm install
npm run dev       # Servidor de desarrollo
npm run typecheck # Validación estricta TypeScript
npm test          # Suite de pruebas (Vitest)
npm run build     # Compilación de producción
npm run preview   # Vista previa local de la PWA compilada
```
