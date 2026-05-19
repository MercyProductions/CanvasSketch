import type { SourceImage, Stroke } from "../types/canvas";

interface LibraryDrawing {
  key: string;
  label: string;
  category?: "animals" | "objects" | "symbols" | "faces" | "nature" | "game";
  aliases: string[];
  strokes: Array<Array<[number, number]>>;
}

const drawings: LibraryDrawing[] = [
  {
    key: "cat",
    label: "Cat",
    aliases: ["cat", "cat face", "kitten"],
    strokes: [
      [[20, 52], [26, 28], [40, 42], [50, 36], [60, 42], [74, 28], [80, 52], [74, 72], [58, 82], [42, 82], [26, 72], [20, 52]],
      [[38, 55], [40, 57], [38, 59]],
      [[62, 55], [60, 57], [62, 59]],
      [[50, 60], [47, 66], [53, 66], [50, 60]],
      [[34, 68], [18, 64]],
      [[34, 72], [18, 74]],
      [[66, 68], [82, 64]],
      [[66, 72], [82, 74]]
    ]
  },
  {
    key: "dog",
    label: "Dog",
    aliases: ["dog", "puppy", "dog face"],
    strokes: [
      [[24, 48], [30, 34], [48, 30], [66, 34], [76, 50], [72, 70], [58, 82], [42, 82], [28, 70], [24, 48]],
      [[28, 45], [16, 34], [14, 62], [28, 58]],
      [[72, 45], [84, 34], [86, 62], [72, 58]],
      [[40, 54], [40, 57]],
      [[60, 54], [60, 57]],
      [[46, 64], [50, 68], [54, 64]],
      [[42, 72], [50, 76], [58, 72]]
    ]
  },
  {
    key: "house",
    label: "House",
    aliases: ["house", "home"],
    strokes: [
      [[18, 50], [50, 22], [82, 50]],
      [[26, 48], [26, 82], [74, 82], [74, 48]],
      [[44, 82], [44, 62], [56, 62], [56, 82]],
      [[34, 56], [44, 56], [44, 66], [34, 66], [34, 56]],
      [[60, 56], [70, 56], [70, 66], [60, 66], [60, 56]]
    ]
  },
  {
    key: "tree",
    label: "Tree",
    aliases: ["tree", "pine", "plant"],
    strokes: [
      [[50, 18], [24, 48], [38, 48], [20, 68], [42, 68], [34, 84], [66, 84], [58, 68], [80, 68], [62, 48], [76, 48], [50, 18]],
      [[46, 84], [46, 96], [54, 96], [54, 84]]
    ]
  },
  {
    key: "car",
    label: "Car",
    aliases: ["car", "auto", "vehicle"],
    strokes: [
      [[18, 62], [28, 48], [42, 38], [62, 38], [76, 50], [86, 62], [82, 72], [18, 72], [18, 62]],
      [[36, 48], [45, 42], [56, 42], [66, 50]],
      [[30, 74], [30, 82], [42, 82], [42, 74]],
      [[66, 74], [66, 82], [78, 82], [78, 74]]
    ]
  },
  {
    key: "face",
    label: "Face",
    aliases: ["face", "smile", "smiley", "happy"],
    strokes: [
      [[50, 18], [66, 22], [78, 34], [82, 50], [78, 66], [66, 78], [50, 82], [34, 78], [22, 66], [18, 50], [22, 34], [34, 22], [50, 18]],
      [[38, 44], [40, 46], [38, 48]],
      [[62, 44], [60, 46], [62, 48]],
      [[34, 60], [42, 70], [58, 70], [66, 60]]
    ]
  },
  {
    key: "star",
    label: "Star",
    aliases: ["star"],
    strokes: [[[50, 16], [60, 40], [86, 40], [65, 56], [74, 84], [50, 66], [26, 84], [35, 56], [14, 40], [40, 40], [50, 16]]]
  },
  {
    key: "heart",
    label: "Heart",
    aliases: ["heart", "love"],
    strokes: [[[50, 82], [24, 56], [18, 38], [28, 24], [44, 30], [50, 40], [56, 30], [72, 24], [82, 38], [76, 56], [50, 82]]]
  },
  {
    key: "sword",
    label: "Sword",
    aliases: ["sword", "blade"],
    strokes: [
      [[50, 12], [58, 54], [50, 78], [42, 54], [50, 12]],
      [[28, 60], [72, 60]],
      [[44, 78], [56, 78], [56, 92], [44, 92], [44, 78]]
    ]
  },
  {
    key: "computer",
    label: "Computer",
    aliases: ["computer", "pc", "monitor"],
    strokes: [
      [[18, 24], [82, 24], [82, 68], [18, 68], [18, 24]],
      [[42, 68], [42, 80], [58, 80], [58, 68]],
      [[32, 84], [68, 84]]
    ]
  },
  {
    key: "fish",
    label: "Fish",
    category: "animals",
    aliases: ["fish", "shark"],
    strokes: [
      [[18, 54], [34, 38], [62, 36], [82, 54], [62, 72], [34, 70], [18, 54]],
      [[18, 54], [8, 42], [8, 66], [18, 54]],
      [[66, 52], [68, 54], [66, 56]]
    ]
  },
  {
    key: "flower",
    label: "Flower",
    category: "nature",
    aliases: ["flower", "plant", "rose"],
    strokes: [
      [[50, 44], [42, 28], [50, 16], [58, 28], [50, 44]],
      [[50, 44], [66, 36], [82, 44], [66, 52], [50, 44]],
      [[50, 44], [58, 60], [50, 72], [42, 60], [50, 44]],
      [[50, 44], [34, 52], [18, 44], [34, 36], [50, 44]],
      [[50, 72], [50, 96]],
      [[50, 82], [34, 74]],
      [[50, 86], [66, 78]]
    ]
  },
  {
    key: "sun",
    label: "Sun",
    category: "nature",
    aliases: ["sun", "sunny"],
    strokes: [
      [[50, 28], [62, 34], [68, 50], [62, 66], [50, 72], [38, 66], [32, 50], [38, 34], [50, 28]],
      [[50, 10], [50, 22]],
      [[50, 78], [50, 92]],
      [[8, 50], [22, 50]],
      [[78, 50], [92, 50]],
      [[20, 20], [30, 30]],
      [[70, 70], [82, 82]],
      [[80, 20], [70, 30]],
      [[30, 70], [18, 82]]
    ]
  },
  {
    key: "cloud",
    label: "Cloud",
    category: "nature",
    aliases: ["cloud", "weather"],
    strokes: [
      [[20, 62], [20, 52], [30, 46], [40, 48], [46, 36], [62, 36], [68, 48], [80, 48], [88, 58], [82, 70], [28, 70], [20, 62]]
    ]
  },
  {
    key: "rocket",
    label: "Rocket",
    category: "game",
    aliases: ["rocket", "ship", "spaceship"],
    strokes: [
      [[50, 12], [64, 38], [58, 76], [50, 88], [42, 76], [36, 38], [50, 12]],
      [[40, 58], [24, 74], [42, 72]],
      [[60, 58], [76, 74], [58, 72]],
      [[46, 34], [50, 30], [54, 34], [50, 38], [46, 34]],
      [[44, 86], [36, 98]],
      [[56, 86], [64, 98]]
    ]
  },
  {
    key: "crown",
    label: "Crown",
    category: "symbols",
    aliases: ["crown", "king", "queen"],
    strokes: [
      [[18, 72], [24, 34], [42, 58], [50, 24], [58, 58], [76, 34], [82, 72], [18, 72]],
      [[24, 80], [76, 80]]
    ]
  },
  {
    key: "question",
    label: "Question",
    category: "symbols",
    aliases: ["question", "question mark", "unknown"],
    strokes: [
      [[34, 34], [42, 22], [60, 22], [70, 34], [66, 48], [54, 56], [50, 66]],
      [[50, 82], [50, 84]]
    ]
  }
];

function pathToStroke(path: Array<[number, number]>, index: number): Stroke {
  return {
    id: `library-${index + 1}`,
    points: path.map(([x, y]) => ({ x, y })),
    strength: index === 0 ? 1 : 0.72,
    priority: index === 0 ? 1 : index < 4 ? 2 : 4,
    category: index === 0 ? "main-outline" : index < 4 ? "defining-feature" : "small-detail"
  };
}

function svgFromDrawing(drawing: LibraryDrawing) {
  const paths = drawing.strokes
    .map((stroke) => {
      const d = stroke.map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
      return `<path d="${d}" />`;
    })
    .join("");

  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="transparent"/><g fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`
  )}`;
}

function defaultCategory(key: string) {
  if (["cat", "dog", "fish"].includes(key)) {
    return "animals";
  }

  if (["tree", "flower", "sun", "cloud"].includes(key)) {
    return "nature";
  }

  if (["star", "heart", "crown", "question"].includes(key)) {
    return "symbols";
  }

  if (["face"].includes(key)) {
    return "faces";
  }

  if (["rocket", "sword"].includes(key)) {
    return "game";
  }

  return "objects";
}

export const drawingLibrary = drawings.map(({ key, label, category }) => ({ key, label, category: category || defaultCategory(key) }));

export const templatePacks = [
  { key: "animals", label: "Animal Pack" },
  { key: "objects", label: "Object Pack" },
  { key: "symbols", label: "Symbol Pack" },
  { key: "faces", label: "Face Pack" },
  { key: "nature", label: "Nature Pack" },
  { key: "game", label: "Game Pack" }
].map((pack) => ({
  ...pack,
  items: drawingLibrary.filter((item) => item.category === pack.key)
}));

export function findLibraryDrawing(prompt: string) {
  const normalized = prompt.trim().toLowerCase();
  return drawings.find((drawing) => drawing.aliases.some((alias) => normalized.includes(alias))) || null;
}

export function createLibrarySource(prompt: string): { sourceImage: SourceImage; strokes: Stroke[] } | null {
  const drawing = findLibraryDrawing(prompt);
  if (!drawing) {
    return null;
  }

  return {
    sourceImage: {
      id: `prompt-${drawing.key}-${Date.now()}`,
      name: drawing.label,
      type: "prompt",
      dataUrl: svgFromDrawing(drawing),
      mimeType: "image/svg+xml",
      width: 100,
      height: 100,
      metadata: {
        prompt,
        title: drawing.label,
        altText: drawing.aliases.join(", ")
      }
    },
    strokes: drawing.strokes.map(pathToStroke)
  };
}
