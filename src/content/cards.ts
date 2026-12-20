import type { ComponentType } from 'react'
import type { Lang } from '../lib/i18n'
import { CalfPump, Collagen, LongRoad, ProteinDay, QuietQuad, RepairCrew } from './diagrams'
import type { DiagramProps } from './diagrams'

/**
 * Biology cards. Rules for adding one:
 *  - Set `checked` only after the card's claims were compared with a source that was actually read.
 *    Unchecked cards say so on screen.
 *  - The "today" line ties the biology back to the plan; it never adds a new instruction.
 *  - Sources link to a PubMed search by title when there is no verified PMC id, so a link
 *    can never point at the wrong paper.
 */
export interface Card {
  id: string
  day: number
  title: Record<Lang, string>
  lede: Record<Lang, string>
  body: Record<Lang, string[]>
  today: Record<Lang, string>
  Diagram: ComponentType<DiagramProps>
  checked: boolean
  sources: { label: string; url: string }[]
}

const pubmed = (title: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(title)}`

export const CARDS: Card[] = [
  {
    id: 'repair-crew',
    day: 1,
    title: { en: 'The repair crew moves in', es: 'Llega el equipo de reparación' },
    lede: { en: 'Swelling is not damage. It is the first shift of the rebuild.', es: 'La hinchazón no es daño. Es el primer turno de la reconstrucción.' },
    body: {
      en: [
        'Surgery is a controlled injury, and your body answers it the way it answers every injury: with inflammation. In the first hours, blood vessels open up and immune cells pour into the knee. Fluid comes with them. That fluid is most of the swelling you feel.',
        'Over the next days the crew changes. Clean-up cells clear away damaged tissue and release the signals that call in the builders. By the end of the first week, builder cells start laying down new collagen.',
        'Inflammation is necessary, but too much of it for too long slows everything down. That is why the plan treats swelling as the boss.',
      ],
      es: [
        'La cirugía es una lesión controlada, y tu cuerpo responde como a cualquier lesión: con inflamación. En las primeras horas los vasos se abren y las células de defensa llenan la rodilla. Con ellas llega líquido. Ese líquido es casi toda la hinchazón que sientes.',
        'En los días siguientes cambia el equipo. Las células de limpieza quitan el tejido dañado y mandan las señales que llaman a los constructores. Al final de la primera semana, las células constructoras empiezan a poner colágeno nuevo.',
        'La inflamación es necesaria, pero demasiada por mucho tiempo frena todo. Por eso el plan dice que la hinchazón manda.',
      ],
    },
    today: {
      en: 'Elevate with support under the calf and heel, and log your swelling each morning. More swollen than yesterday means a step back.',
      es: 'Eleva con apoyo bajo la pantorrilla y el talón, y anota la hinchazón cada mañana. Más hinchado que ayer significa un paso atrás.',
    },
    Diagram: RepairCrew,
    checked: false,
    sources: [{ label: 'Guo & DiPietro, Factors affecting wound healing, J Dent Res 2010', url: pubmed('Guo DiPietro Factors affecting wound healing') }],
  },
  {
    id: 'calf-pump',
    day: 2,
    title: { en: 'Your second heart is in your calf', es: 'Tu segundo corazón está en la pantorrilla' },
    lede: { en: 'Why thirty boring ankle pumps matter so much right now.', es: 'Por qué treinta bombeos de tobillo aburridos importan tanto ahora.' },
    body: {
      en: [
        'The heart pushes blood down to your feet, but getting it back up is mostly the job of your leg muscles. Deep veins run through the calf, and they have one-way valves inside. When the calf contracts, it squeezes those veins and the valves only let blood go up.',
        'Lying in bed with a braced leg switches that pump off. Slow blood is one of the reasons clots can form after surgery. After ACL surgery that happens in roughly 0.5 to 2.2% of people: uncommon, but serious enough to watch for.',
        'An ankle pump is the smallest possible way to turn the pump back on.',
      ],
      es: [
        'El corazón empuja la sangre hasta los pies, pero subirla de regreso es sobre todo trabajo de los músculos de la pierna. Por la pantorrilla pasan venas profundas con válvulas de una sola dirección. Cuando la pantorrilla se contrae, aprieta esas venas y las válvulas solo dejan subir la sangre.',
        'Estar en cama con la pierna en brace apaga esa bomba. La sangre lenta es una de las razones por las que se pueden formar coágulos después de una cirugía. Después de una cirugía de LCA pasa en más o menos 0.5 a 2.2% de las personas: poco común, pero lo bastante serio para vigilarlo.',
        'Un bombeo de tobillo es la forma más pequeña de volver a encender la bomba.',
      ],
    },
    today: {
      en: 'Ankle pumps in every block. New calf pain or swelling is on your call-the-surgeon list. Never wait it out.',
      es: 'Bombeos de tobillo en cada bloque. Dolor o hinchazón nueva en la pantorrilla está en tu lista de llamar al cirujano. Nunca esperes a que pase.',
    },
    Diagram: CalfPump,
    checked: false,
    sources: [
      { label: 'Venous thromboembolism after ACL reconstruction, 2025', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12183651/' },
    ],
  },
  {
    id: 'quiet-quad',
    day: 3,
    title: { en: 'Why your quad went quiet', es: 'Por qué tu cuádriceps se apagó' },
    lede: { en: 'Part of the weakness is the signal, not only the muscle.', es: 'Parte de la debilidad es la señal, no solo el músculo.' },
    body: {
      en: [
        'Right after knee surgery, many people find they cannot fully tighten their quad, even when they try hard. Part of that is a reflex called arthrogenic muscle inhibition.',
        'Swelling and pain in the joint change the messages the knee sends to the spinal cord. The spinal cord answers by turning down the drive to the quadriceps. In experiments, adding fluid to a healthy knee was enough to weaken the quad right away. How much swelling explains it after a real injury is still debated.',
        'This is why waking up the quad is an early goal of rehab. When to start squeezing is your surgeon’s call.',
      ],
      es: [
        'Justo después de una cirugía de rodilla, muchos notan que no pueden apretar del todo el cuádriceps, aunque lo intenten fuerte. Parte de eso es un reflejo llamado inhibición muscular artrogénica.',
        'La hinchazón y el dolor en la articulación cambian los mensajes que la rodilla manda a la médula espinal. La médula responde bajándole el volumen al cuádriceps. En experimentos, poner líquido en una rodilla sana bastó para debilitar el cuádriceps de inmediato. Cuánto explica la hinchazón después de una lesión real todavía se discute.',
        'Por eso despertar el cuádriceps es una meta temprana de la rehabilitación. Cuándo empezar a apretar lo decide tu cirujano.',
      ],
    },
    today: {
      en: 'Elevate and log your swelling. Quad squeezes join your blocks once your surgeon says yes: ask, then switch them on in Settings.',
      es: 'Eleva y anota la hinchazón. Las contracciones entran a tus bloques cuando tu cirujano diga que sí: pregunta y actívalas en Ajustes.',
    },
    Diagram: QuietQuad,
    checked: true,
    sources: [{ label: 'Rice & McNair, Quadriceps arthrogenic muscle inhibition, Semin Arthritis Rheum 2010', url: 'https://pubmed.ncbi.nlm.nih.gov/19954822/' }],
  },
  {
    id: 'protein-day',
    day: 4,
    title: { en: 'Protein: four sparks a day', es: 'Proteína: cuatro chispas al día' },
    lede: { en: 'Muscle is rebuilt and broken down all day. Meals decide which side wins.', es: 'El músculo se construye y se desgasta todo el día. Las comidas deciden quién gana.' },
    body: {
      en: [
        'Muscle is never finished. It is constantly broken down and rebuilt. A protein meal switches on a few hours of building, then it fades.',
        'When a limb stops moving, the main change seems to be on the building side. The response to each meal gets smaller. Researchers call that anabolic resistance, and it is a big part of why an immobilized leg shrinks so fast.',
        'You cannot fully stop it while the leg is locked. Extra protein has not clearly prevented the loss in studies, but your plan gives the body regular chances to build: protein spread across the day, around 40 g at each of four meals.',
      ],
      es: [
        'El músculo nunca está terminado. Se desgasta y se reconstruye todo el tiempo. Una comida con proteína enciende unas horas de construcción, y luego se apaga.',
        'Cuando una pierna deja de moverse, el cambio principal parece estar en la construcción. La respuesta a cada comida se hace más pequeña. Se llama resistencia anabólica, y es gran parte de por qué una pierna inmóvil se encoge tan rápido.',
        'No lo puedes frenar del todo mientras la pierna está bloqueada. En los estudios, más proteína no ha evitado claramente la pérdida, pero tu plan le da al cuerpo oportunidades regulares de construir: proteína repartida en el día, unos 40 g en cada una de cuatro comidas.',
      ],
    },
    today: {
      en: 'Tap the 40 g chips on Today as you eat. The diagram here uses your real taps.',
      es: 'Toca los 40 g en Hoy cuando comas. El diagrama de aquí usa tus toques reales.',
    },
    Diagram: ProteinDay,
    checked: true,
    sources: [
      { label: 'Tipton, Nutritional support for exercise-induced injuries, Sports Med 2015', url: 'https://pubmed.ncbi.nlm.nih.gov/26553492/' },
      { label: 'Wall et al., Disuse impairs the muscle protein synthetic response to protein ingestion', url: 'https://pubmed.ncbi.nlm.nih.gov/24108315/' },
    ],
  },
  {
    id: 'collagen',
    day: 5,
    title: { en: 'Guava is graft food', es: 'La guayaba alimenta el injerto' },
    lede: { en: 'Your new ligament is made of collagen, and collagen needs vitamin C to hold together.', es: 'Tu ligamento nuevo está hecho de colágeno, y el colágeno necesita vitamina C para mantenerse firme.' },
    body: {
      en: [
        'Ligaments and tendons are mostly collagen: three protein chains wound into a tight rope called a triple helix.',
        'To lock those chains together, your cells need enzymes that only work with vitamin C. Without enough of it, the rope comes out loose and weak. That is what scurvy is: collagen failing everywhere at once.',
        'You do not need megadoses. You need it present while you are building, which for you is every day for the next year.',
      ],
      es: [
        'Los ligamentos y tendones son sobre todo colágeno: tres cadenas de proteína enrolladas en una cuerda firme llamada triple hélice.',
        'Para trabar esas cadenas, tus células necesitan enzimas que solo funcionan con vitamina C. Sin suficiente, la cuerda sale floja y débil. Eso es el escorbuto: el colágeno fallando en todo el cuerpo a la vez.',
        'No necesitas megadosis. Necesitas que esté presente mientras construyes, que para ti es todos los días del próximo año.',
      ],
    },
    today: {
      en: 'Guava, papaya, citrus or peppers alongside a protein meal, as your plan says.',
      es: 'Guayaba, papaya, cítricos o chile dulce junto a una comida con proteína, como dice tu plan.',
    },
    Diagram: Collagen,
    checked: false,
    sources: [
      { label: 'Shaw et al., Vitamin C-enriched gelatin supplementation augments collagen synthesis, Am J Clin Nutr 2017', url: pubmed('Vitamin C-enriched gelatin supplementation before intermittent activity augments collagen synthesis') },
      { label: 'Tipton, Nutritional support for exercise-induced injuries, Sports Med 2015', url: 'https://pubmed.ncbi.nlm.nih.gov/26553492/' },
    ],
  },
  {
    id: 'long-road',
    day: 6,
    title: { en: 'The graft becomes a ligament', es: 'El injerto se vuelve ligamento' },
    lede: { en: 'A slow transformation, a year or more, with a weaker stretch early on.', es: 'Una transformación lenta, de un año o más, con un tramo más débil al principio.' },
    body: {
      en: [
        'The tendon the surgeon used was never a ligament. Once it is in your knee it goes through a process called ligamentization: some of its original cells die, new blood vessels grow in, new cells move in, and the tissue slowly remodels toward ligament.',
        'The middle of that process is the risky part. While the graft is being revascularized and remodeled, roughly weeks 4 to 12, its mechanical properties are poor, perhaps lowest around weeks 6 to 8. Much of that timing comes from animals and small human biopsy studies, so treat it as a guide. Maturing takes a year or more.',
        'This is the biology behind your rules. Each month of waiting before returning to sport, up to 9 months, cut reinjuries by about half in one study.',
      ],
      es: [
        'El tendón que usó el cirujano nunca fue ligamento. Ya en tu rodilla pasa por un proceso llamado ligamentización: parte de sus células originales mueren, crecen vasos nuevos, llegan células nuevas, y el tejido se remodela poco a poco hacia ligamento.',
        'La mitad de ese proceso es la parte riesgosa. Mientras el injerto se revasculariza y se remodela, más o menos entre las semanas 4 y 12, sus propiedades mecánicas son pobres, quizá lo mínimo cerca de la 6 a la 8. Mucho de ese calendario viene de animales y de pocos estudios con biopsias humanas, así que tómalo como guía. Madurar toma un año o más.',
        'Esta es la biología detrás de tus reglas. Cada mes de espera antes de volver al deporte, hasta los 9 meses, redujo las relesiones a casi la mitad en un estudio.',
      ],
    },
    today: {
      en: 'Checks, not dates. When the knee feels great around week 8, this diagram is why the gate still decides.',
      es: 'Pruebas, no fechas. Cuando la rodilla se sienta genial por la semana 8, este diagrama es la razón de que la prueba siga decidiendo.',
    },
    Diagram: LongRoad,
    checked: true,
    sources: [
      { label: 'Moretti et al., Graft Intra-Articular Remodeling and Bone Incorporation in ACL Reconstruction, J Clin Med 2022', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9693137/' },
      { label: 'Claes et al., The "ligamentization" process in ACL reconstruction, Am J Sports Med 2011', url: 'https://pubmed.ncbi.nlm.nih.gov/21515806/' },
      { label: 'Grindem et al., Simple decision rules can reduce reinjury risk, Br J Sports Med 2016', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4912389' },
    ],
  },
]

/** Today's card: the one written for this day, or a rotation once the set runs out. */
export function cardForDay(day: number): Card {
  const exact = CARDS.find((c) => c.day === day)
  if (exact) return exact
  if (day < 1) return CARDS[0]
  return CARDS[(day - 1) % CARDS.length]
}

export function cardById(id: string): Card | undefined {
  return CARDS.find((c) => c.id === id)
}
