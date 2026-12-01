export interface IQueuePublisher<T> {
  publish(message: T): Promise<void>;
}
