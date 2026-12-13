export interface ICacheProvider {
  deleteByPattern(pattern: string): Promise<void>;
}
