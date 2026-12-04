import '@testing-library/jest-dom'

// Configura el entorno de React para soportar act(...) sin advertencias
;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
