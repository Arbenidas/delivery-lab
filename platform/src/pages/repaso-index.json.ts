import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

/**
 * La cola de repaso corre en el cliente y necesita el contenido de la lección
 * para poder preguntar algo concreto. Este índice publica lo mínimo: la
 * pregunta clave, la regla y las confusiones frecuentes.
 */
export const GET: APIRoute = async () => {
  const [lessons, modules] = await Promise.all([
    getCollection('lessons'),
    getCollection('modules'),
  ]);
  const moduleTitles = new Map(modules.map((entry) => [entry.data.id, entry.data.title]));
  const moduleOrder = new Map(modules.map((entry) => [entry.data.id, entry.data.order]));
  const index = Object.fromEntries(
    lessons.map((lesson) => {
      const data = lesson.data;
      const shared = {
        title: data.title,
        slug: data.slug,
        moduleId: data.moduleId,
        moduleTitle: moduleTitles.get(data.moduleId) ?? data.moduleId,
        moduleOrder: moduleOrder.get(data.moduleId) ?? 0,
      };
      return [
        data.id,
        data.method === 'contrast'
          ? {
              ...shared,
              method: 'contrast' as const,
              keyQuestion: data.commit.keyQuestion,
              rule: data.contrast.rule,
              misconceptions: data.contrast.misconceptions.map((item) => ({
                id: item.id,
                claim: item.claim,
                whyWrong: item.whyWrong,
              })),
            }
          : { ...shared, method: 'legacy' as const, prompts: data.reviewPrompts },
      ];
    }),
  );
  return new Response(JSON.stringify(index), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
