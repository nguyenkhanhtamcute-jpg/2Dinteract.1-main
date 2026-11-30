import {
  Footprints,
  Globe,
  GraduationCap,
  HeartPulse,
  Landmark,
  Leaf,
  Megaphone,
  Sun,
  Users,
  Building2,
  type LucideIcon,
} from "lucide-react";

export interface Prompt {
  question: string;
  keyPhrases: string[];
}

export interface Topic {
  id: string;
  unit: number;
  name: string;
  description: string;
  icon: LucideIcon;
  prompts: Prompt[];
}

export const topics: Topic[] = [
  {
    id: "unit-1",
    unit: 1,
    name: "A Long and Healthy Life",
    description: "Unit 1 — Healthy habits, diets and lifestyles.",
    icon: HeartPulse,
    prompts: [
      {
        question:
          "Describe your daily routine. How do you keep your body and mind healthy?",
        keyPhrases: ["work out", "a balanced diet", "cut down on", "stay in shape"],
      },
      {
        question:
          "Some people believe fast food is the main cause of health problems. What is your opinion?",
        keyPhrases: ["in my opinion", "for instance", "lead to", "as a result"],
      },
      {
        question:
          "Give advice to a friend who wants to live a longer, healthier life.",
        keyPhrases: ["you should", "avoid", "make sure", "it is important to"],
      },
    ],
  },
  {
    id: "unit-2",
    unit: 2,
    name: "The Generation Gap",
    description: "Unit 2 — Family life and differences between generations.",
    icon: Users,
    prompts: [
      {
        question:
          "Describe a difference between your parents' generation and yours. Give examples.",
        keyPhrases: ["on the other hand", "whereas", "attitude towards", "in contrast"],
      },
      {
        question:
          "Do you think children should obey their parents in every situation? Explain why or why not.",
        keyPhrases: ["I believe", "respect", "make their own decisions", "agree with"],
      },
      {
        question:
          "Tell about a time you had a disagreement with a family member and how you solved it.",
        keyPhrases: ["argued about", "put myself in their shoes", "compromise", "in the end"],
      },
    ],
  },
  {
    id: "unit-3",
    unit: 3,
    name: "Cities of the Future",
    description: "Unit 3 — Smart cities, transport and sustainable living.",
    icon: Building2,
    prompts: [
      {
        question:
          "Describe the city you would like to live in the future. What makes it special?",
        keyPhrases: ["sustainable", "public transport", "quality of life", "renewable energy"],
      },
      {
        question:
          "What are the biggest problems in cities today, and how can we solve them?",
        keyPhrases: ["traffic jams", "air pollution", "the government should", "solve"],
      },
      {
        question:
          "Would you prefer to live in a big city or the countryside? Explain your reasons.",
        keyPhrases: ["prefer", "because", "on the contrary", "opportunities"],
      },
    ],
  },
  {
    id: "unit-4",
    unit: 4,
    name: "ASEAN and Viet Nam",
    description: "Unit 4 — ASEAN countries, culture and cooperation.",
    icon: Globe,
    prompts: [
      {
        question:
          "Introduce Viet Nam to a visitor from another ASEAN country. What should they see and try?",
        keyPhrases: ["famous for", "cultural", "must-see", "I recommend"],
      },
      {
        question:
          "Why is it important for countries in ASEAN to work together? Give your opinion.",
        keyPhrases: ["cooperation", "economic growth", "peace", "benefit from"],
      },
      {
        question:
          "Talk about a tradition or festival in Viet Nam that you would share with the world.",
        keyPhrases: ["celebrate", "take place", "traditional", "passed down"],
      },
    ],
  },
  {
    id: "unit-5",
    unit: 5,
    name: "Global Warming",
    description: "Unit 5 — Climate change, causes and solutions.",
    icon: Sun,
    prompts: [
      {
        question:
          "What causes global warming, and how does it affect our daily lives?",
        keyPhrases: ["greenhouse gases", "carbon footprint", "rise", "extreme weather"],
      },
      {
        question:
          "What can students like you do to help fight climate change?",
        keyPhrases: ["save energy", "recycle", "reduce", "make a difference"],
      },
      {
        question:
          "Describe a type of extreme weather and its effects on people.",
        keyPhrases: ["such as", "destroy", "flood", "as a consequence"],
      },
    ],
  },
  {
    id: "unit-6",
    unit: 6,
    name: "Preserving Our Heritage",
    description: "Unit 6 — Historic sites, traditions and preservation.",
    icon: Landmark,
    prompts: [
      {
        question:
          "Describe a heritage site in Viet Nam that you have visited or would like to visit.",
        keyPhrases: ["historic", "architectural", "recognised by UNESCO", "worth visiting"],
      },
      {
        question:
          "Why is it important to preserve our cultural heritage? What can young people do?",
        keyPhrases: ["protect", "identity", "raise awareness", "pass on"],
      },
      {
        question:
          "Some old buildings are replaced by modern ones. Do you think this is a good thing?",
        keyPhrases: ["in my view", "demolish", "heritage value", "balance"],
      },
    ],
  },
  {
    id: "unit-7",
    unit: 7,
    name: "Education Options for School-leavers",
    description: "Unit 7 — Universities, vocational training and career paths.",
    icon: GraduationCap,
    prompts: [
      {
        question:
          "What do you plan to do after finishing school? Explain your choice.",
        keyPhrases: ["apply for", "higher education", "vocational", "my goal is to"],
      },
      {
        question:
          "Is university the only path to a successful career? Discuss.",
        keyPhrases: ["not necessarily", "on the other hand", "gain experience", "succeed"],
      },
      {
        question:
          "Describe your dream job and the skills you need for it.",
        keyPhrases: ["dream job", "require", "skilled at", "pursue"],
      },
    ],
  },
  {
    id: "unit-8",
    unit: 8,
    name: "Becoming Independent",
    description: "Unit 8 — Life skills, self-reliance and independence.",
    icon: Footprints,
    prompts: [
      {
        question:
          "What does being independent mean to you? Who is the most independent person you know?",
        keyPhrases: ["rely on", "make decisions", "responsible", "stand on my own"],
      },
      {
        question:
          "What life skills should teenagers learn before leaving home? Why?",
        keyPhrases: ["manage money", "cook", "time management", "essential"],
      },
      {
        question:
          "Tell about a time you did something difficult without any help.",
        keyPhrases: ["on my own", "managed to", "proud of", "learned to"],
      },
    ],
  },
  {
    id: "unit-9",
    unit: 9,
    name: "Social Issues",
    description: "Unit 9 — Peer pressure, bullying and modern social problems.",
    icon: Megaphone,
    prompts: [
      {
        question:
          "What is peer pressure, and how does it affect teenagers? Give examples.",
        keyPhrases: ["peer pressure", "fit in", "influence", "resist"],
      },
      {
        question:
          "What should schools do to stop bullying? Share your suggestions.",
        keyPhrases: ["take action", "support", "punish", "safe environment"],
      },
      {
        question:
          "How does social media change the way young people behave and feel?",
        keyPhrases: ["spend hours", "compare", "addicted to", "in my experience"],
      },
    ],
  },
  {
    id: "unit-10",
    unit: 10,
    name: "The Ecosystem",
    description: "Unit 10 — Ecosystems, food chains and conservation.",
    icon: Leaf,
    prompts: [
      {
        question:
          "Describe an ecosystem you know. What living things depend on each other there?",
        keyPhrases: ["food chain", "depend on", "survive", "balance"],
      },
      {
        question:
          "Why should we protect endangered animals? What can be done?",
        keyPhrases: ["endangered", "habitat", "protect", "die out"],
      },
      {
        question:
          "What happens to an ecosystem when one species disappears? Explain the effects.",
        keyPhrases: ["break the balance", "affect", "in turn", "collapse"],
      },
    ],
  },
];

export function getTopic(id: string): Topic {
  return topics.find((t) => t.id === id) ?? topics[0];
}
