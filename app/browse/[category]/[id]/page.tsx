// Serves /catalog/agents/<id>?language=de-DE and the like: see the rewrites in next.config.ts.
export { default, generateMetadata } from '@/app/catalog/[category]/[id]/page';
