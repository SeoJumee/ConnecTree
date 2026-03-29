export interface GardenUser {
  id: string;
  name: string;
  role?: string;
  photo?: string;
  color: string;
  type: number;
}

export interface ConnectionNode {
  id: string;
  parent: string | null;
  x: number;
  z: number;
}
