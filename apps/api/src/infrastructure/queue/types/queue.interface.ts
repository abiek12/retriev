export interface IQueueProvider<T> {
  publish(message: T): Promise<void>;
}
