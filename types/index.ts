export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  status: number;
}

export interface NavLink {
  label: string;
  href: string;
  icon?: string;
}
