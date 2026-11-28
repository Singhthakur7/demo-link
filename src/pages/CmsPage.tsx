import { Link, useParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';

export function CmsPageView() {
  const { slug } = useParams();
  const { cmsPages } = useStore();

  const page = cmsPages.find((p) => p.slug === slug && p.published);

  if (!page) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl font-semibold text-[#18211C]">Page Not Found</h1>
        <p className="text-sm text-[#5A645E]">This informational page is currently unavailable.</p>
        <Link to="/" className="inline-block px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg">
          Return Home
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-[65vh]">
      <SeoHead
        title={page.seoTitle || page.title}
        description={page.seoDescription || page.content.slice(0, 155)}
      />

      <div className="bg-[#FAF9F7] border-b border-[#E7E2DA] py-12">
        <div className="max-w-3xl mx-auto px-4 lg:px-6 space-y-2">
          <nav className="text-xs text-[#5A645E] flex items-center gap-2">
            <Link to="/" className="hover:text-[#1F4E3D]">Home</Link>
            <span>/</span>
            <span className="text-[#18211C]">{page.title}</span>
          </nav>
          <h1 className="font-display text-4xl lg:text-5xl font-semibold text-[#18211C]">{page.title}</h1>
        </div>
      </div>

      <article className="max-w-3xl mx-auto px-4 lg:px-6 py-12 space-y-5 text-[15px] text-[#3B443F] leading-relaxed">
        {page.content.split('\n\n').map((para, idx) => (
          <p key={idx} className="whitespace-pre-line">
            {para}
          </p>
        ))}
      </article>
    </div>
  );
}
