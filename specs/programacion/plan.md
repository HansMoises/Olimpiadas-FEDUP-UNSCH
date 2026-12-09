# Plan — Programación

Dominio puro (sorteo, fixture, conflictos) probado sin I/O. La API reutiliza identidad, permisos, idempotencia y escritura atómica. El sorteo y su fixture se guardan en un único batch. La publicación lee D1, valida con Zod y escribe en R2 primero los datos y al final el manifiesto. El portal usa un cliente de instantáneas con polling según visibilidad.
