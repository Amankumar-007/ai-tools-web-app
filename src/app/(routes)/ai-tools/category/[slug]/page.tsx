import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ALL_CATEGORIES, getCategoryBySlug } from '@/lib/categories';
import { getFallbackTools } from '@/services/aiToolsDb';
import { getToolsForCategory } from '@/lib/categoryTools';
import CategoryDetailClient from './CategoryDetailClient';
import { createPageMetadata, SITE_URL } from '@/metadata-utils';
import JsonLd, { breadcrumbListStructuredData } from '@/components/JsonLd';
import { categoryTitle, INDEXABLE_CATEGORY_MIN_TOOLS } from '@/lib/category-seo';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) {
    return {
      title: 'Category Not Found | Tomato AI',
    };
  }

  const count = getToolsForCategory(slug, getFallbackTools()).tools.length;

  return createPageMetadata({
    title: categoryTitle(category.name, count),
    description: `Compare ${count} ${category.name} AI tools by pricing and features. ${category.description}`,
    // Thin hubs stay reachable and pass link value, but are not offered for indexing.
    noIndex: count < INDEXABLE_CATEGORY_MIN_TOOLS,
    keywords: [category.name, `${category.name} AI`, 'best AI tools', ...category.keywords],
    path: `/ai-tools/category/${category.slug}`,
  });
}

// Unknown addresses are a real 404, not a 200 page that says "not found".
export const dynamicParams = false;

export async function generateStaticParams() {
  return ALL_CATEGORIES.map((cat) => ({
    slug: cat.slug,
  }));
}

export default async function CategoryDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const baseTools = getFallbackTools();
  const { tools } = getToolsForCategory(slug, baseTools);

  // Get 6 related categories
  const relatedCategories = ALL_CATEGORIES.filter((c) => c.slug !== slug).slice(0, 6);

  const pageUrl = `${SITE_URL}/ai-tools/category/${category.slug}`;
  // One linked graph: the hub page, the tools it lists (in display order) and its breadcrumb trail.
  const collection = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${pageUrl}#webpage`,
    url: pageUrl,
    name: `${category.name} AI tools`,
    description: category.description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    publisher: { '@id': `${SITE_URL}/#organization` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: tools.length,
      itemListElement: tools.slice(0, 50).map((tool, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: tool.name,
        url: `${SITE_URL}/ai-tools/${tool.slug}`,
      })),
    },
  };

  return (
    <>
    <JsonLd data={collection} />
    <JsonLd
      data={breadcrumbListStructuredData([
        { name: 'Home', url: SITE_URL },
        { name: 'AI Tools', url: `${SITE_URL}/ai-tools` },
        { name: category.name, url: pageUrl },
      ])}
    />
    <CategoryDetailClient
      category={category}
      tools={tools}
      relatedCategories={relatedCategories}
    />
    </>
  );
}
