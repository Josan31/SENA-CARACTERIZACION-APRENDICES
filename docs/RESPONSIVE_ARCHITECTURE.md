# Arquitectura Responsive — Caracteriza SENA

Esta guía documenta la arquitectura base para hacer responsive todas las **pantallas** (`src/app/**/page.tsx`) de manera uniforme, rápida y sin duplicar estilos.

Los **componentes compartidos** (`src/components/**`) y los **layouts institucionales** (`src/app/admin/layout.tsx`, `src/app/aprendiz/layout.tsx`) ya cuentan con soporte responsive (menú lateral en Drawer móvil con `Sheet`, cabeceras adaptativas, tarjetas y formularios fluidos).

---

## 1. Breakpoints (Mobile-First, Tailwind CSS v4)

| Token | Ancho mínimo | Uso principal |
| :--- | :--- | :--- |
| Base | `0px` | Móvil (1 columna, drawer lateral, padding `px-4`, botones `w-full`) |
| `sm` | `640px` | Móvil grande (padding `px-6`, acciones en fila `sm:flex-row`) |
| `md` | `768px` | Tablet (grillas de 2 columnas, tablas cómodas) |
| `lg` | `1024px` | Escritorio (sidebar fijo `w-60`, padding `px-8`, layouts divididos) |
| `xl` | `1280px` | Escritorio amplio (grillas de 3–4 columnas) |

Reglas generales:
1. Diseñar siempre **mobile-first**: las clases sin prefijo aplican a móvil.
2. Usar `min-w-0` en contenedores `flex` o `grid` que contengan textos largos, inputs o tablas.
3. Nunca usar anchos fijos (`w-[600px]`) sin `max-w-full` o prefijo responsive (`lg:w-[600px]`).

---

## 2. Primitivas de Layout (`@/components/layout`)

Importar desde `@/components/layout`:

```tsx
import {
  PageContainer,
  PageHeader,
  ResponsiveGrid,
  ResponsiveTable,
} from "@/components/layout";
```

### `PageContainer`
Envuelve el contenido de cada pantalla con padding adaptativo (`px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8`), ancho máximo y `min-w-0`:

```tsx
<PageContainer maxWidth="7xl" className="space-y-6">
  {/* contenido */}
</PageContainer>
```

### `PageHeader`
Cabecera estándar que apila título y botones en móvil y los alinea en fila desde `sm`:

```tsx
<PageHeader
  eyebrow="Gestión institucional"
  title="Carga de Aprendices"
  description="Importa aprendices mediante CSV o consulta los registros activos."
  actions={<button className="w-full sm:w-auto ...">Nuevo registro</button>}
/>
```

### `ResponsiveGrid`
Presets listos para las grillas más comunes:
- `variant="metrics"` → `1 → 2 (sm) → 4 (xl)` columnas.
- `variant="cards"` → `1 → 2 (md) → 3 (xl)` columnas.
- `variant="two-col"` → `1 → 2 (md)` columnas.
- `variant="split"` → `1 → 12 (lg)` columnas.

```tsx
<ResponsiveGrid variant="metrics">
  <MetricCard ... />
  <MetricCard ... />
</ResponsiveGrid>
```

### `ResponsiveTable`
Evita que tablas anchas rompan el viewport en móvil habilitando scroll horizontal interno seguro:

```tsx
<ResponsiveTable mobileHint="Desliza horizontalmente para ver todas las columnas">
  <table className="w-full text-left text-sm">...</table>
</ResponsiveTable>
```

---

## 3. Hooks Responsive (`@/hooks`)

- `useMediaQuery(query, defaultValue)`: evalúa cualquier media query de forma segura para SSR.
- `useIsMobile()`: `true` cuando el viewport es `< 768px` (`< md`).
- `useIsTabletOrBelow()`: `true` cuando el viewport es `< 1024px` (`< lg`, modo Drawer).
- `useBreakpoint()`: devuelve `"base" | "sm" | "md" | "lg" | "xl" | "2xl"`.

---

## 4. Recetas para Migrar Pantallas (`src/app/**/page.tsx`)

### A. Pantallas tipo Dashboard (`/admin`, `/aprendiz`)
1. Reemplazar el contenedor raíz `<div className="flex-1 space-y-8 p-8">` por `<PageContainer className="space-y-6 lg:space-y-8">`.
2. Usar `<PageHeader>` para el saludo/título superior y botón de recarga.
3. Usar `<ResponsiveGrid variant="metrics">` para `MetricCard` y `<ResponsiveGrid variant="cards">` para `QuickActionCard`.

### B. Pantallas con Tablas y Filtros (`/admin/aprendices`, `/admin/administracion`, `/admin/historial`, `/admin/resultados`)
1. Envolver la página en `<PageContainer>`.
2. Usar `<PageHeader>` con botones de acción (`flex-wrap`).
3. Agrupar filtros/buscadores en `flex flex-col sm:flex-row sm:flex-wrap gap-3`.
4. Envolver cada `<table>` con `<ResponsiveTable>`.

### C. Pantallas de Formularios (`/admin/formularios/**`, `/aprendiz/formularios/**`)
1. Usar `<PageContainer maxWidth="5xl">` (los componentes `DynamicFormRenderer` y `FormularioWizardCompleto` ya son responsive internamente).

### D. Pantallas de Perfil y Autenticación (`/admin/perfil`, `/aprendiz/perfil`, `/login`, `/cambiar-password`)
1. Usar `<PageContainer maxWidth="4xl">`, grillas `grid-cols-1 md:grid-cols-2` y botones `w-full sm:w-auto`.

---

## 5. Estado Actual: Lo Realizado vs. Lo Pendiente

### Lo que ya se hizo (Componentes, Layouts y Arquitectura Base)
- **Hooks y primitivas reutilizables:**
  - `src/hooks/useMediaQuery.ts` y `src/hooks/useBreakpoint.ts` (`useIsMobile`, `useIsTabletOrBelow`, `useBreakpoint`).
  - `src/components/layout/`: `PageContainer`, `PageHeader`, `ResponsiveGrid`, `ResponsiveTable` y `ResponsiveSidebarShell`.
- **Navegación y cabeceras:**
  - `src/app/admin/layout.tsx` y `src/app/aprendiz/layout.tsx`: `flex-col lg:flex-row`.
  - `src/components/admin/Sidebar.tsx` y `src/components/aprendiz/SidebarAprendiz.tsx`: barra superior móvil (`< lg`) + Drawer lateral (`Sheet`) con cierre automático al navegar, manteniendo el sidebar fijo en escritorio (`lg+`).
  - `src/components/admin/DashboardHeader.tsx` y `src/components/aprendiz/TopNavAprendiz.tsx`: paddings adaptativos, buscador/etiquetas con `min-w-0` y modal de perfil adaptable.
- **Componentes UI, Admin, Perfil y Formularios:**
  - `AdminBanner`, `MetricCard`, `QuickActionCard`, `PanelResultadosCaracterizacion`, `FormQuestionsManager`, `ProfileEditor`, `DialogContent` (`max-h-[90dvh] overflow-y-auto`), `DynamicFormRenderer` y `FormularioWizardCompleto`.
- **Pruebas unitarias base:**
  - `src/components/layout/layout.test.tsx` y `src/hooks/useBreakpoint.test.tsx`.

### Lo que falta (Pantallas `src/app/**/page.tsx`)
Falta migrar las pantallas para usar `PageContainer`, `PageHeader`, `ResponsiveGrid` y `ResponsiveTable` según las recetas de la sección 4:
- **Admin:**
  - `src/app/admin/page.tsx`
  - `src/app/admin/aprendices/page.tsx`
  - `src/app/admin/formularios/page.tsx`
  - `src/app/admin/resultados/page.tsx`, `resultados/[id]/page.tsx`, `resultados-0.1/page.tsx`, `resultados-0.2/page.tsx`
  - `src/app/admin/administracion/page.tsx`, `administracion/fichas/page.tsx`, `administracion/regionales-centros/page.tsx`
  - `src/app/admin/historial/page.tsx`
  - `src/app/admin/perfil/page.tsx`
- **Aprendiz:**
  - `src/app/aprendiz/page.tsx`
  - `src/app/aprendiz/formularios/page.tsx`
  - `src/app/aprendiz/resultados/page.tsx`
  - `src/app/aprendiz/descargas/page.tsx`
  - `src/app/aprendiz/perfil/page.tsx`
- **Autenticación:**
  - `src/app/(auth)/login/page.tsx` y `src/app/(auth)/cambiar-password/page.tsx` (revisión de espaciados y vista móvil/tablet).
- **Verificación pendiente:**
  - Revisión visual de todas las pantallas anteriores en `375px` (móvil), `768px` (tablet) y `1280px` (escritorio).

