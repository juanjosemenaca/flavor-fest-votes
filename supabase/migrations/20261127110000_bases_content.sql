-- Texto de Bases y términos editable desde admin (por idioma)

CREATE TABLE public.bases_content (
  locale TEXT PRIMARY KEY CHECK (locale IN ('es', 'ca', 'en', 'eu')),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 1 AND char_length(title) <= 300),
  lead TEXT NOT NULL DEFAULT '' CHECK (char_length(lead) <= 2000),
  body TEXT NOT NULL DEFAULT '' CHECK (char_length(body) <= 100000),
  map_query TEXT NOT NULL DEFAULT 'Carrer de Martí 136, 08024 Barcelona, Spain'
    CHECK (char_length(map_query) <= 500),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.bases_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read bases content"
  ON public.bases_content
  FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert bases content"
  ON public.bases_content
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Admins can update bases content"
  ON public.bases_content
  FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Admins can delete bases content"
  ON public.bases_content
  FOR DELETE
  TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE TRIGGER update_bases_content_updated_at
  BEFORE UPDATE ON public.bases_content
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

COMMENT ON TABLE public.bases_content IS
  'Bases y términos: title/lead/body por idioma. En body, {{mapa}} inserta el mapa.';

INSERT INTO public.bases_content (locale, title, lead, body, map_query)
VALUES (
  'es',
  'Bases y términos del concurso',
  'Normas y consejos sobre la participación en AITORTILLA, uso de la plataforma digital AITORTILLA.COM, consumo responsable de vino y modelos varios de chantaje a la organización.',
  $md$## 1. Objeto y ámbito

AITORTILLA es un concurso gastronómico de pintxos. Tiene por objeto fomentar la creatividad en la cocina, el encuentro entre equipos y asistentes, la crítica positiva y también destructiva de las artes ajenas en la elaboración de los más locos pintxos, tapas, raciones, antojitos imaginables.

## 2. Dónde y cuándo

Como en la anterior edición, el concurso tendrá lugar el próximo **28 de marzo, a las 13:00**, en la **calle Martí 136**, de Barcelona.

{{mapa}}

## 3. Qué traer, qué hacer

Trae lo necesario para preparar o presentar tu pintxo y para disfrutar del evento con seguridad. Es decir: no te vengas muy arriba, es una casa y no una cocina profesional, contaréis con un microondas como mucho para calentar el pintxo, pero piensa en todo lo necesario para montarlo y que quede decente y rico.

Se tendrán que preparar **25 raciones del pintxo**, tapa, ración o como lo quieras llamar.

Cada pintxo tendrá que presentarse en directo, micro en mano, y tendrá que tener un **título o nombre representativo**.

Se podrá elegir **una canción** para la presentación del pintxo; su reproducción durante el concurso quedará sujeta al estado mental y físico del DJ elegido para dicho trabajo.

El pintxo puede ser salado, dulce, mixto, puede ser líquido, sólido o incluso extrasensorial, pero no se aceptan tortillas a concurso... fuera de concurso sí; si queréis traer una tortilla, encantados: la organización la sabrá apreciar.

**Entrar sin vino está prohibido; otros néctares de dioses, con o sin alcohol, serán siempre bienvenidos, pero si no hay vino no hay pintxo…**

## 4. Categorías del Concurso

Se votarán las siguientes categorías:

- **Mejor pintxo:** no hace falta decir nada más….
- **Mejor presentación:** fantasía de composiciones, formas, puesta en escena, el pintxo más instagrameable, la perfección, postureo del bueno.
- **Más original:** coño, no me lo esperaba, joder qué curioso, innovador, un genio…
- **Pintxo basura:** lo peor, merece irse, a la piscina, qué asco, pantera rosa…
- **Pintxo ilusión:** parecía que sí pero… es una mierda… no pintaba nada mal, en su mente parecía perfecto… pero es una basura… se ha esforzado, lo ha vendido bien, se lo ha trabajado… pero no lo suficiente…

**Todos los pintxos ganadores se irán a casa con un premio acorde a sus méritos y logros… … … …**

## 5. Votación

La votación del público se realiza mediante códigos de acceso individuales (escaneando un código QR). Cada código permite votar según la configuración establecida (habitualmente un pintxo por categoría). Los votos deben emitirse de buena fe. El organizador se reserva anular votos que detecte como fraudulentos, duplicados o generados de forma automatizada.

Se contará con el ya clásico comité de recuento de votos, esta vez apoyado por las nuevas tecnologías, que de forma totalmente imparcial y sin ánimo de joder a nadie, supervisará el recuento mientras los asistentes se pondrán finos.

## 6. Esto se alarga fijo

Tras el concurso, votaciones, discursos, entrega de premios etc, la organización, al igual que el año pasado tendrá todo preparado para un buen tardeo-merienda-cena, eso si, a las 11 de la noche todos fuera por el bien de la convivencia con los vecinos.

Los destinos posteriores nunca se saben....

## 7. Aceptación y modificaciones

Participar en AITORTILLA supone la aceptación de estas bases. El organizador podrá actualizar este texto por necesidades del evento; la versión publicada en la web hará fe. Las cuestiones no previstas se resolverán por el organizador, cuya decisión en el desarrollo del concurso será inapelable en el ámbito del evento.

**Pero claro está que cualquier regalo, halago material en formas varias, sobrecito o cualquier otro arte de afecto capitalista parecido, podrá conllevar cambios positivos para todos; desde la organización apoyamos el soborno en su forma más rudimentaria y básica, ¿por qué no? En esta vida saber hacerlo bien es un arte.**

## 8. Datos personales, imagen y contenidos

Los datos personales tratados en el marco del concurso (por ejemplo, al validar un código o al subir fotografías) se gestionarán de acuerdo con la normativa vigente en materia de protección de datos y la información facilitada por el responsable del tratamiento. Las imágenes del evento podrán difundirse en medios o en esta web, respetando la legislación aplicable y las indicaciones del organizador.

bla, bla bla$md$,
  'Carrer de Martí 136, 08024 Barcelona, Spain'
);
