ALTER TABLE presupuesto ADD COLUMN estado text NOT NULL DEFAULT 'propuesto' CHECK (estado IN ('propuesto','aprobado'));
CREATE TABLE panel_meta (clave text PRIMARY KEY CHECK (clave IN ('datos','revision')), valor text NOT NULL);
