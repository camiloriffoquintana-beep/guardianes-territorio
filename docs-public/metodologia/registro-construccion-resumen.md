# Resumen publico del proceso de construccion

## Proposito

Este documento resume las decisiones conceptuales principales que dieron forma al instrumento *Guardianes del Territorio*. No reemplaza el registro completo de trabajo, pero deja visibles las definiciones que afectan el diseno metodologico y la implementacion tecnica.

## Punto de partida

El instrumento fue leido primero desde su codebase. Ese analisis permitio identificar una arquitectura ya orientada a:
- registro geolocalizado de experiencias territoriales,
- captura de subjetividad como dato valido,
- memoria territorial y comparacion temporal,
- funcionamiento offline,
- sintesis interpretativa asistida por IA,
- validacion comunitaria.

## Decisiones centrales

### 1. Conocimiento enactuado como base del instrumento

Se adopto una nocion de conocimiento corporizado y situado en el territorio. La app no busca solo recolectar observaciones tecnicas, sino registrar experiencias relacionales entre personas, lugar, memoria y conflicto.

### 2. Cinco categorias de experiencia

Se mantuvieron cinco categorias:
- encuentro con ser vivo,
- cambio,
- practica de cuidado,
- amenaza,
- momento especial.

La decision busca cubrir tanto relaciones positivas con el territorio como tensiones, deterioros y memorias significativas.

### 3. Emocion como dato metodologico

La emocion no se trato como decoracion de interfaz. Se asumio como un indicador de la calidad de la relacion humano-territorio y como parte de la unidad analitica del registro.

### 4. Temporalidad transversal

La temporalidad se definio como una dimension que cruza todas las categorias, no como un atributo exclusivo de la memoria o del cambio. Esto permite registrar presente, pasado reciente, pasado lejano y comparacion.

### 5. Sintesis como devolucion, no solo analisis

La sintesis con IA se redefinio como un mecanismo de retorno para multiples audiencias. Se trabajo con cuatro formatos:
- informe tecnico-relacional,
- relato historico-social,
- sintesis visual,
- carta al territorio.

### 6. Contexto de sintesis aportado por quien consulta

Se descarto depender de perfiles contextuales precargados y mantenidos externamente. La decision fue privilegiar contexto aportado por quien solicita la sintesis, para mantener pertinencia y reducir fragilidad operativa.

### 7. Codigo abierto con datos protegidos

Se fijo una distincion explicita: el codigo puede ser abierto y auditable, mientras que los datos de usuarios requieren politicas de acceso y anonimato mas cuidadosas.

### 8. Validacion entre pares

La validacion se oriento hacia usuarios del territorio y no solo hacia administracion central. La idea es desplazar la autoridad de validacion hacia quienes comparten experiencia y conocimiento situado.

## Tensiones abiertas

Persisten preguntas no resueltas que forman parte del desarrollo futuro:
- como sostener la soberania de datos en adopciones externas,
- cuando un corpus tiene masa critica suficiente para sintesis significativas,
- como articular la app con protocolos de campo reales,
- como equilibrar instrumento doctoral y bien comun comunitario de largo plazo.

## Impacto en la app

Estas decisiones conceptuales se reflejan en componentes concretos:
- estructura del formulario,
- modelo de temporalidad,
- consentimiento y accesos,
- arquitectura offline-first,
- plan de validacion y sintesis,
- politicas de acceso y exportacion.
