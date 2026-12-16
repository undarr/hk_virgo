import { makeInkField } from './inkField';

self.onmessage = ({data:[width,height]}) => {
  const field=makeInkField(width,height);
  self.postMessage(field,[field.buffer]);
};
