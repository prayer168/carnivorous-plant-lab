declare module "lab-data" {
  export const models: {
    name: string;
    labels: string[];
    tip: string;
    url: string;
  }[];
  export const internal: string[];
  export const sessions: {
    id: string;
    month: string;
    status: string;
    title: string;
  }[];
  export const lessons: string[];
  export type Plant = {
    id: string;
    name: string;
    scientific_name: string;
    spelling?: string;
    genus: string;
    family: string;
    trap_type: string;
    biome: string;
    area: string;
    image: string;
    author: string;
    license: string;
    photo: string;
    kew: string;
    gb: string;
    conservation_lookup: string;
    refs: { title: string; url: string; id: string }[];
  };
  export const atlas: Plant[];
}
