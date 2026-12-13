export interface EventShareInput {
  name: string;
  description: string;
}

export interface EventShareData {
  title: string;
  url: string;
  text?: string;
}

export function getEventShareData(event: EventShareInput, url: string): EventShareData {
  const description = event.description.trim();
  return {
    title: event.name,
    url,
    ...(description ? { text: description } : {}),
  };
}
