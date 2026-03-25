export type VisibilityType = 'public' | 'private' | 'partial';

export interface GroupInfo {
  id: string;
  name: string;
  members: PersonInfo[];
}

export interface PersonInfo {
  id: string;
  name: string;
}

export interface VisibilitySettings {
  type: VisibilityType;
  selectedPersonIds: string[];
}

export interface VisibilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (settings: VisibilitySettings) => void;
  initialSettings?: VisibilitySettings;
  groups?: GroupInfo[];
  people?: PersonInfo[];
}
