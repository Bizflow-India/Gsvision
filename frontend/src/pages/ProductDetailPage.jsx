import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck, Eye, PhoneCall, MessageCircle, FileText, CheckCircle2,
  ChevronRight, ArrowLeft, Download, Send, AlertCircle
} from 'lucide-react';
import { useWebsite } from '../context/WebsiteContext';
import ProductCard from '../components/products/ProductCard';
import SafeImage from '../components/common/SafeImage';
import api from '../services/api';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { settings, openEnquiryModal } = useWebsite();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [activeImage, setActiveImage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Quick enquiry form state
  const [enquiryForm, setEnquiryForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    companyName: '',
    quantity: 1,
    message: ''
  });
  const [enquiryLoading, setEnquiryLoading] = useState(false);
  const [enquirySuccess, setEnquirySuccess] = useState(false);
  const [enquiryError, setEnquiryError] = useState('');

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      setError(false);
      try {
        const res = await api.get(`/products/${slug}`);
        if (res.data.success && res.data.product) {
          setProduct(res.data.product);
          setActiveImage(res.data.product.mainImage || '/assets/categories/cctv.png');
          setRelatedProducts(res.data.relatedProducts || []);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error('Error loading product details:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    loadProduct();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    if (!enquiryForm.fullName || !enquiryForm.mobile) {
      setEnquiryError('Name and mobile number are required.');
      return;
    }

    setEnquiryLoading(true);
    setEnquiryError('');

    try {
      const res = await api.post('/enquiries/product', {
        ...enquiryForm,
        productId: product.id,
        message: `[Product: ${product.name} (${product.modelNumber})]\n${enquiryForm.message || 'Customer requested wholesale quotation.'}`
      });

      if (res.data.success) {
        setEnquirySuccess(true);
      } else {
        setEnquiryError(res.data.message || 'Submission failed.');
      }
    } catch (err) {
      setEnquiryError(err.response?.data?.message || 'Failed to submit enquiry.');
    } finally {
      setEnquiryLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-pulse">
          <div className="bg-slate-200 h-96 rounded-2xl" />
          <div className="space-y-4">
            <div className="bg-slate-200 h-8 rounded-md w-3/4" />
            <div className="bg-slate-200 h-4 rounded-md w-1/2" />
            <div className="bg-slate-200 h-24 rounded-md" />
            <div className="bg-slate-200 h-40 rounded-md" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h2 className="text-2xl font-bold text-slate-900">Security Product Not Found</h2>
        <p className="text-sm text-slate-500">
          The requested camera model or accessory is currently not in our catalog or the link has changed.
        </p>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B192C] text-white rounded-xl text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Products Catalog</span>
        </Link>
      </div>
    );
  }

  const imagesList = product.images && product.images.length > 0
    ? product.images.map(img => img.imageUrl)
    : [product.mainImage || '/assets/categories/cctv.png'];

  const whatsappUrl = `https://wa.me/${(settings?.whatsappNumber || '918308209470').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    `Hello GS Vision team, I want to enquire about ${product.name} (Model: ${product.modelNumber}). Please share price and availability.`
  )}`;

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-slate-500">
          <Link to="/" className="hover:text-slate-800">Home</Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <Link to="/products" className="hover:text-slate-800">Products</Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <Link to={`/products?category=${product.category?.slug}`} className="hover:text-slate-800">
            {product.category?.name}
          </Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="font-semibold text-slate-900 truncate max-w-xs">{product.modelNumber}</span>
        </nav>

        {/* Product Hero Grid: Gallery + Core Info */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Gallery Column */}
          <div className="lg:col-span-5 space-y-4">
            {/* Main Active Image */}
            <div className="relative bg-slate-50 border border-slate-200 rounded-2xl h-80 sm:h-96 flex items-center justify-center p-6 overflow-hidden">
              <span className="absolute top-4 left-4 bg-[#0B192C] text-white text-xs font-mono font-bold px-3 py-1 rounded-md shadow-xs z-10">
                {product.modelNumber}
              </span>
              <SafeImage
                src={activeImage}
                alt={product.name}
                type="product"
                className="max-h-full max-w-full object-contain filter drop-shadow-xl transition-all duration-300 hover:scale-105"
              />
            </div>

            {/* Thumbnail Selectors */}
            {imagesList.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-2">
                {imagesList.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(imgUrl)}
                    className={`w-16 h-16 rounded-xl border-2 p-1 bg-slate-50 shrink-0 transition-all cursor-pointer ${
                      activeImage === imgUrl ? 'border-sky-600 shadow-md' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <SafeImage
                      src={imgUrl}
                      type="product"
                      categorySlug={product.category?.slug}
                      alt=""
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Core Info Column */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-600 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200">
                  {product.category?.name}
                </span>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                  ● In Stock (Sangamner Hub)
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
                {product.name}
              </h1>

              <div className="flex items-center gap-4 text-xs text-slate-500 font-mono">
                <span>Model: <strong className="text-slate-800">{product.modelNumber}</strong></span>
                <span>•</span>
                <span>Universal DVR Support</span>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed pt-2">
                {product.description || product.shortDescription}
              </p>

              {/* Key Features Highlights */}
              <div className="pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Key Features & Advantages
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Universal Compatibility (All DVRs)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>In-Built High Sensitivity Microphone</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Full-Color Ultra Low-Light Night Vision</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>2-Year Direct Replacement Warranty</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
              <button
                onClick={() => openEnquiryModal(product)}
                className="px-6 py-3.5 bg-[#0B192C] hover:bg-sky-800 text-white text-xs sm:text-sm font-bold rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
              >
                <PhoneCall className="w-4 h-4 text-sky-400" />
                <span>Request Wholesale Quotation</span>
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3.5 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs sm:text-sm font-bold rounded-xl shadow-md transition-all flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat on WhatsApp</span>
              </a>

              {product.datasheetUrl && (
                <a
                  href={product.datasheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold rounded-xl transition-all flex items-center gap-2"
                >
                  <Download className="w-4 h-4 text-slate-600" />
                  <span>Datasheet</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Technical Specifications Table & Fast Quote Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Specifications Table */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#0B192C]">Technical Specifications</h3>
                <p className="text-xs text-slate-500">Verified factory hardware parameters</p>
              </div>
              <ShieldCheck className="w-6 h-6 text-sky-600" />
            </div>

            {product.specifications && product.specifications.length > 0 ? (
              <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                {product.specifications.map((spec, idx) => (
                  <div key={idx} className="py-3 grid grid-cols-3 gap-4">
                    <span className="font-semibold text-slate-500">{spec.specKey}</span>
                    <span className="col-span-2 font-medium text-slate-900">{spec.specValue}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Standard technical specifications apply.</p>
            )}
          </div>

          {/* Direct Quotation Form */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-lg font-bold text-[#0B192C]">Instant Price Enquiry</h3>
            <p className="text-xs text-slate-500">
              Submit your required quantity to receive installer & dealer discounted rates.
            </p>

            {enquirySuccess ? (
              <div className="text-center py-6 space-y-2 bg-emerald-50 rounded-2xl p-4 border border-emerald-200">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-sm text-emerald-900">Enquiry Submitted!</h4>
                <p className="text-xs text-emerald-700">We will call or WhatsApp you with quotation details shortly.</p>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="space-y-3 text-xs">
                {enquiryError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 p-2.5 rounded-lg flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{enquiryError}</span>
                  </div>
                )}

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    value={enquiryForm.fullName}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, fullName: e.target.value })}
                    placeholder="Enter your name"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Mobile / WhatsApp Number *</label>
                  <input
                    type="tel"
                    required
                    value={enquiryForm.mobile}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, mobile: e.target.value })}
                    placeholder="10-digit mobile"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs sm:text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Email (Optional)</label>
                    <input
                      type="email"
                      value={enquiryForm.email}
                      onChange={(e) => setEnquiryForm({ ...enquiryForm, email: e.target.value })}
                      placeholder="email@example.com"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Required Quantity</label>
                    <input
                      type="number"
                      min="1"
                      value={enquiryForm.quantity}
                      onChange={(e) => setEnquiryForm({ ...enquiryForm, quantity: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs sm:text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Project Notes / Location</label>
                  <textarea
                    rows="2"
                    value={enquiryForm.message}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, message: e.target.value })}
                    placeholder="Specify project site, cable length, or discount enquiry..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs sm:text-sm"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={enquiryLoading}
                  className="w-full py-3 bg-[#0B192C] hover:bg-sky-800 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
                >
                  <Send className="w-4 h-4" />
                  <span>{enquiryLoading ? 'Submitting...' : 'Request Quote Now'}</span>
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <div className="pt-8 space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <h3 className="text-xl font-bold text-[#0B192C]">Related Products & Accessories</h3>
              <Link to={`/products?category=${product.category?.slug}`} className="text-xs font-bold text-sky-600 hover:underline">
                View all in {product.category?.name} →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
