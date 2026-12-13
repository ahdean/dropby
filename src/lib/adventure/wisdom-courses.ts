/**
 * Free courses to go further with each Wisdom Cards topic: open university
 * courses (MIT OpenCourseWare, Open Yale Courses, Harvard, Stanford) and a
 * few other free teachers (Khan Academy, OpenStax's open textbooks, Penn
 * State's open geography course, 3Blue1Brown, Hugging Face). Every link was
 * checked to open a real course page (Smarthistory's home page turns
 * automated checks away, so that one was left as it is).
 *
 * `levels` says which of a topic's decks (I, II, III) a course suits best;
 * left out, it suits all three.
 */
import type { Deck, TopicId } from "./wisdom";

export interface Course {
  /** Who teaches it: "MIT", "Yale", "Khan Academy"… */
  by: string;
  name: string;
  url: string;
  levels?: (1 | 2 | 3)[];
}

type L = Course["levels"];
const ocw = (slug: string, name: string, levels?: L): Course => ({ by: "MIT", name, url: `https://ocw.mit.edu/courses/${slug}/`, levels });
const yale = (path: string, name: string, levels?: L): Course => ({ by: "Yale", name, url: `https://oyc.yale.edu/${path}`, levels });
const harvard = (slug: string, name: string, levels?: L): Course => ({ by: "Harvard", name, url: `https://pll.harvard.edu/course/${slug}`, levels });
const khan = (path: string, name: string, levels?: L): Course => ({ by: "Khan Academy", name, url: `https://www.khanacademy.org/${path}`, levels });
const openstax = (slug: string, name: string, levels?: L): Course => ({ by: "OpenStax", name: `${name} (free textbook)`, url: `https://openstax.org/details/books/${slug}`, levels });

export const COURSES: Partial<Record<TopicId, Course[]>> = {
  maths: [khan("math/arithmetic", "Arithmetic", [1, 2]), khan("math/pre-algebra", "Pre-algebra", [1, 2]), ocw("6-042j-mathematics-for-computer-science-spring-2015", "6.042J Mathematics for Computer Science", [3])],
  science: [khan("science/biology", "Biology", [1, 2]), khan("science/chemistry", "Chemistry", [1, 2]), ocw("7-01sc-fundamentals-of-biology-fall-2011", "7.01SC Fundamentals of Biology", [2, 3])],
  geography: [{ by: "Penn State", name: "GEOG 30: Environment and Society in a Changing World", url: "https://www.e-education.psu.edu/geog030/" }],
  history: [
    khan("humanities/world-history", "World history", [1, 2]),
    ocw("21h-001-how-to-stage-a-revolution-fall-2013", "21H.001 How to Stage a Revolution", [2]),
    yale("history/hist-202", "HIST 202: European Civilization, 1648–1945", [2]),
    ocw("21h-009-the-world-1400-present-spring-2014", "21H.009 The World 1400–Present", [3]),
    yale("history/hist-210", "HIST 210: The Early Middle Ages, 284–1000", [3]),
  ],
  philosophy: [
    ocw("24-00-problems-of-philosophy-fall-2019", "24.00 Problems of Philosophy", [1, 2]),
    { by: "Harvard", name: "Justice, with Michael Sandel", url: "https://justiceharvard.org/", levels: [1, 2] },
    yale("death/phil-176", "PHIL 176: Death", [2]),
    ocw("24-241-logic-i-fall-2009", "24.241 Logic I", [3]),
  ],
  novels: [
    ocw("21l-471-major-english-novels-spring-2009", "21L.471 Major English Novels", [1, 2]),
    ocw("21l-472-major-european-novels-fall-2008", "21L.472 Major European Novels", [2]),
    yale("english/engl-291", "ENGL 291: The American Novel Since 1945", [3]),
    yale("english/engl-300", "ENGL 300: Introduction to Theory of Literature", [3]),
  ],
  film: [ocw("21l-011-the-film-experience-fall-2013", "21L.011 The Film Experience")],
  music: [ocw("21m-011-introduction-to-western-music-fall-2024", "21M.011 Introduction to Western Music")],
  art: [khan("humanities/art-history", "Art history (with Smarthistory)"), { by: "Smarthistory", name: "Smarthistory: art history from the cave to today", url: "https://smarthistory.org/" }],
  stats: [khan("math/statistics-probability", "Statistics and probability", [1, 2]), ocw("18-05-introduction-to-probability-and-statistics-spring-2022", "18.05 Introduction to Probability and Statistics", [2, 3])],
  algebra: [khan("math/algebra", "Algebra 1", [1]), khan("math/algebra2", "Algebra 2", [2, 3])],
  geometry: [khan("math/geometry", "Geometry", [1, 2]), khan("math/trigonometry", "Trigonometry", [2]), ocw("18-900-geometry-and-topology-in-the-plane-spring-2023", "18.900 Geometry and Topology in the Plane", [3])],
  cs: [
    harvard("cs50-introduction-computer-science", "CS50: Introduction to Computer Science", [1, 2]),
    ocw("6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016", "6.0001 Introduction to Computer Science and Programming in Python", [1]),
    ocw("6-006-introduction-to-algorithms-spring-2020", "6.006 Introduction to Algorithms", [2]),
    ocw("18-404j-theory-of-computation-fall-2020", "18.404J Theory of Computation", [3]),
  ],
  physics: [
    ocw("8-01sc-classical-mechanics-fall-2016", "8.01SC Classical Mechanics", [1]),
    yale("physics/phys-200", "PHYS 200: Fundamentals of Physics I", [1, 2]),
    yale("physics/phys-201", "PHYS 201: Fundamentals of Physics II", [2, 3]),
    ocw("8-03sc-physics-iii-vibrations-and-waves-fall-2016", "8.03SC Vibrations and Waves", [3]),
  ],
  chemistry: [ocw("5-111sc-principles-of-chemical-science-fall-2014", "5.111SC Principles of Chemical Science"), khan("science/chemistry", "Chemistry", [1, 2])],
  space: [ocw("12-400-the-solar-system-spring-2006", "12.400 The Solar System", [1, 2]), openstax("astronomy-2e", "Astronomy 2e"), yale("astronomy/astr-160", "ASTR 160: Frontiers and Controversies in Astrophysics", [3])],
  molbio: [ocw("7-01sc-fundamentals-of-biology-fall-2011", "7.01SC Fundamentals of Biology", [1]), ocw("res-7-008-7-28x-molecular-biology", "7.28x Molecular Biology", [2, 3])],
  anatomy: [openstax("anatomy-and-physiology-2e", "Anatomy and Physiology 2e"), khan("science/health-and-medicine", "Health and medicine", [1, 2])],
  ecology: [yale("ecology-and-evolutionary-biology/eeb-122", "EEB 122: Principles of Evolution, Ecology and Behavior"), ocw("1-018j-ecology-i-the-earth-system-fall-2009", "1.018J Ecology I: The Earth System", [2, 3])],
  economics: [
    ocw("14-01-principles-of-microeconomics-fall-2023", "14.01 Principles of Microeconomics", [1, 2]),
    ocw("14-02-principles-of-macroeconomics-spring-2023", "14.02 Principles of Macroeconomics", [1, 2]),
    yale("economics/econ-159", "ECON 159: Game Theory", [1, 3]),
    yale("economics/econ-252", "ECON 252: Financial Markets", [3]),
  ],
  mythology: [
    harvard("ancient-greek-hero", "The Ancient Greek Hero", [1]),
    yale("classics/clcv-205", "CLCV 205: Introduction to Ancient Greek History", [2]),
    ocw("21l-001-foundations-of-western-culture-homer-to-dante-fall-2008", "21L.001 Foundations of Western Culture: Homer to Dante", [3]),
  ],
  psychology: [yale("introduction-psychology/psyc-110", "PSYC 110: Introduction to Psychology"), ocw("9-00sc-introduction-to-psychology-fall-2011", "9.00SC Introduction to Psychology"), openstax("psychology-2e", "Psychology 2e", [3])],
  poetry: [ocw("21l-004-reading-poetry-spring-2018", "21L.004 Reading Poetry", [1, 2]), yale("english/engl-310", "ENGL 310: Modern Poetry", [2, 3])],
  drama: [
    ocw("21l-005-introduction-to-drama-fall-2016", "21L.005 Introduction to Drama", [1]),
    ocw("21l-009-shakespeare-spring-2004", "21L.009 Shakespeare", [2]),
    harvard("shakespeares-hamlet-ghost", "Shakespeare's Hamlet: The Ghost", [2]),
    ocw("21l-486-modern-drama-spring-2006", "21L.486 Modern Drama", [3]),
  ],
  theory: [ocw("21m-051-fundamentals-of-music-spring-2007", "21M.051 Fundamentals of Music")],
  architecture: [ocw("4-605-introduction-to-the-history-and-theory-of-architecture-spring-2012", "4.605 Introduction to the History and Theory of Architecture"), yale("history-of-art/hsar-252", "HSAR 252: Roman Architecture", [2])],
  calculus: [
    ocw("18-01sc-single-variable-calculus-fall-2010", "18.01SC Single Variable Calculus", [1, 2]),
    { by: "3Blue1Brown", name: "Essence of Calculus", url: "https://www.3blue1brown.com/topics/calculus", levels: [1] },
    ocw("18-02sc-multivariable-calculus-fall-2010", "18.02SC Multivariable Calculus", [3]),
    ocw("18-03sc-differential-equations-fall-2011", "18.03SC Differential Equations", [3]),
  ],
  linalg: [ocw("18-06sc-linear-algebra-fall-2011", "18.06SC Linear Algebra, with Gilbert Strang"), { by: "3Blue1Brown", name: "Essence of Linear Algebra", url: "https://www.3blue1brown.com/topics/linear-algebra", levels: [1, 2] }],
  probability: [harvard("introduction-probability", "Introduction to Probability (Stat 110)"), ocw("6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013", "6.041SC Probabilistic Systems Analysis and Applied Probability", [2, 3])],
  biostat: [
    harvard("health-numbers-quantitative-methods-clinical-public-health-research", "Health in Numbers: Quantitative Methods in Clinical and Public Health Research", [1, 2]),
    harvard("statistics-and-r", "Statistics and R", [2]),
    harvard("causal-diagrams-draw-your-assumptions-your-conclusions", "Causal Diagrams: Draw Your Assumptions Before Your Conclusions", [3]),
  ],
  electro: [ocw("8-02-physics-ii-electricity-and-magnetism-spring-2019", "8.02 Physics II: Electricity and Magnetism", [1, 2]), yale("physics/phys-201", "PHYS 201: Fundamentals of Physics II", [2, 3])],
  thermo: [ocw("8-044-statistical-physics-i-spring-2013", "8.044 Statistical Physics I"), ocw("5-60-thermodynamics-kinetics-spring-2008", "5.60 Thermodynamics and Kinetics", [1, 2])],
  materials: [ocw("3-091-introduction-to-solid-state-chemistry-fall-2018", "3.091 Introduction to Solid-State Chemistry")],
  organic: [yale("chemistry/chem-125a", "CHEM 125a: Freshman Organic Chemistry I"), ocw("5-12-organic-chemistry-i-spring-2005", "5.12 Organic Chemistry I", [2, 3])],
  geology: [ocw("12-001-introduction-to-geology-fall-2013", "12.001 Introduction to Geology")],
  genetics: [ocw("res-7-006-7-03x-genetics", "7.03x Genetics"), ocw("7-03-genetics-fall-2004", "7.03 Genetics", [2, 3])],
  cells: [ocw("res-7-007-7-06x-cell-biology", "7.06x Cell Biology")],
  physiology: [openstax("anatomy-and-physiology-2e", "Anatomy and Physiology 2e"), khan("science/health-and-medicine", "Health and medicine", [1, 2]), ocw("hst-542j-quantitative-physiology-organ-transport-systems-spring-2004", "HST.542J Quantitative Physiology: Organ Transport Systems", [3])],
  worldlit: [harvard("masterpieces-world-literature", "Masterpieces of World Literature"), ocw("21l-001x-foundations-of-world-culture-i-world-civilizations-and-texts-fall-2011", "21L.001X Foundations of World Culture I", [1, 2])],
  inference: [ocw("18-650-statistics-for-applications-fall-2016", "18.650 Statistics for Applications"), harvard("causal-diagrams-draw-your-assumptions-your-conclusions", "Causal Diagrams: Draw Your Assumptions Before Your Conclusions", [3])],
  ml: [
    ocw("6-036-introduction-to-machine-learning-fall-2020", "6.036 Introduction to Machine Learning", [1, 2]),
    { by: "Stanford", name: "CS229: Machine Learning", url: "https://cs229.stanford.edu/", levels: [2, 3] },
    { by: "MIT", name: "6.S191 Introduction to Deep Learning", url: "https://introtodeeplearning.com/", levels: [3] },
  ],
  mechanics: [ocw("8-01sc-classical-mechanics-fall-2016", "8.01SC Classical Mechanics", [1, 2]), ocw("8-09-classical-mechanics-iii-fall-2014", "8.09 Classical Mechanics III", [3])],
  modern: [ocw("8-20-introduction-to-special-relativity-january-iap-2021", "8.20 Introduction to Special Relativity", [1, 2]), ocw("8-701-introduction-to-nuclear-and-particle-physics-fall-2020", "8.701 Introduction to Nuclear and Particle Physics", [3])],
  climate: [ocw("12-340x-global-warming-science-spring-2020", "12.340x Global Warming Science"), yale("geology-and-geophysics/gg-140", "G&G 140: The Atmosphere, the Ocean and Environmental Change", [2, 3])],
  oceanography: [yale("geology-and-geophysics/gg-140", "G&G 140: The Atmosphere, the Ocean and Environmental Change"), ocw("12-808-introduction-to-observational-physical-oceanography-fall-2004", "12.808 Introduction to Observational Physical Oceanography", [3])],
  biochem: [ocw("7-05-general-biochemistry-spring-2020", "7.05 General Biochemistry")],
  neuro: [ocw("9-13-the-human-brain-spring-2019", "9.13 The Human Brain", [1, 2]), harvard("fundamentals-neuroscience-part-1-electrical-properties-neuron", "Fundamentals of Neuroscience", [2, 3]), ocw("9-01-introduction-to-neuroscience-fall-2007", "9.01 Introduction to Neuroscience", [3])],
  epidemiology: [harvard("health-numbers-quantitative-methods-clinical-public-health-research", "Health in Numbers: Quantitative Methods in Clinical and Public Health Research"), ocw("20-102-macroepidemiology-be-102-spring-2005", "20.102 Macroepidemiology", [3])],
  immunology: [ocw("hst-176-cellular-and-molecular-immunology-fall-2005", "HST.176 Cellular and Molecular Immunology")],
  evolution: [yale("ecology-and-evolutionary-biology/eeb-122", "EEB 122: Principles of Evolution, Ecology and Behavior")],
  microbio: [openstax("microbiology", "Microbiology"), ocw("20-106j-systems-microbiology-fall-2006", "20.106J Systems Microbiology", [2, 3]), ocw("1-89-environmental-microbiology-fall-2004", "1.89 Environmental Microbiology", [3])],
  llms: [
    { by: "Andrej Karpathy", name: "Neural Networks: Zero to Hero", url: "https://karpathy.ai/zero-to-hero.html", levels: [1, 2] },
    { by: "Hugging Face", name: "The LLM Course", url: "https://huggingface.co/learn/llm-course", levels: [1, 2] },
    { by: "Stanford", name: "CS324: Large Language Models", url: "https://stanford-cs324.github.io/winter2022/", levels: [3] },
    { by: "Stanford", name: "CS224N: Natural Language Processing with Deep Learning", url: "https://web.stanford.edu/class/cs224n/", levels: [2, 3] },
  ],
  quantum: [ocw("8-04-quantum-physics-i-spring-2016", "8.04 Quantum Physics I", [1, 2]), ocw("8-05-quantum-physics-ii-fall-2013", "8.05 Quantum Physics II", [2, 3])],
  cosmology: [ocw("8-286-the-early-universe-fall-2013", "8.286 The Early Universe"), yale("astronomy/astr-160", "ASTR 160: Frontiers and Controversies in Astrophysics", [2, 3])],
  pharmacology: [ocw("hst-151-principles-of-pharmacology-spring-2005", "HST.151 Principles of Pharmacology"), ocw("9-15-biochemistry-and-pharmacology-of-synaptic-transmission-fall-2007", "9.15 Biochemistry and Pharmacology of Synaptic Transmission", [3])],
};

/** The free courses for a deck: those that suit its level, best first (at most `most`). */
export function coursesFor(d: Pick<Deck, "topic" | "level">, most = 3): Course[] {
  return (COURSES[d.topic] ?? []).filter((c) => !c.levels || c.levels.includes(d.level as 1 | 2 | 3)).slice(0, most);
}
