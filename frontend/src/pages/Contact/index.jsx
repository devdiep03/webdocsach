import React, { useState } from "react";
import {
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  ClockIcon,
  PaperAirplaneIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@heroicons/react/24/outline";
import { 
  FacebookIcon,
  TwitterIcon, 
  LinkedinIcon,
  InstagramIcon
} from 'lucide-react';
import { toast } from "react-hot-toast";

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openFAQ, setOpenFAQ] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      toast.success(
        "Tin nhắn đã được gửi thành công! Chúng tôi sẽ phản hồi trong 24h."
      );
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (error) {
      toast.error("Có lỗi xảy ra. Vui lòng thử lại sau.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleFAQ = (index) => {
    setOpenFAQ(openFAQ === index ? null : index);
  };

  const contactInfo = [
    {
      icon: EnvelopeIcon,
      title: "Email",
      content: "contact@webdocsach.com",
      description: "Gửi email cho chúng tôi bất cứ lúc nào",
    },
    {
      icon: PhoneIcon,
      title: "Điện thoại",
      content: "+84 123 456 789",
      description: "Thứ 2 - Thứ 6, 8:00 - 17:00",
    },
    {
      icon: MapPinIcon,
      title: "Địa chỉ",
      content: "123 Đường ABC, Quận 1, TP.HCM",
      description: "Văn phòng chính của chúng tôi",
    },
    {
      icon: ClockIcon,
      title: "Giờ làm việc",
      content: "Thứ 2 - Thứ 6: 8:00 - 17:00",
      description: "Cuối tuần: 9:00 - 15:00",
    },
  ];

  const faqs = [
    {
      question: "Làm thế nào để đăng ký tài khoản?",
      answer:
        'Bạn có thể đăng ký tài khoản miễn phí bằng cách click vào nút "Đăng ký" ở góc phải trên cùng và điền thông tin cần thiết.',
    },
    {
      question: "Tôi có thể đọc sách offline không?",
      answer:
        "Có, bạn có thể tải sách về máy để đọc offline. Tính năng này có sẵn cho tất cả người dùng đã đăng ký.",
    },
    {
      question: "AI có thể hỗ trợ gì cho tôi?",
      answer:
        "AI của chúng tôi có thể gợi ý sách phù hợp với sở thích, trả lời câu hỏi về nội dung sách, và tóm tắt các chương quan trọng.",
    },
    {
      question: "Làm sao để báo cáo lỗi hoặc đóng góp ý kiến?",
      answer:
        "Bạn có thể sử dụng form liên hệ này hoặc gửi email trực tiếp cho chúng tôi. Mọi phản hồi đều được đánh giá cao.",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 relative overflow-hidden">
      {/* Enhanced background decorative elements */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Primary animated gradient orbs */}
        <div className="absolute top-20 left-20 w-32 h-32 bg-gradient-to-br from-blue-400/30 to-cyan-500/30 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-40 right-20 w-40 h-40 bg-gradient-to-br from-purple-400/30 to-pink-500/30 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/3 w-24 h-24 bg-gradient-to-br from-indigo-400/40 to-blue-500/40 rounded-full blur-2xl animate-bounce delay-500"></div>
        <div className="absolute bottom-20 left-40 w-36 h-36 bg-gradient-to-br from-cyan-400/25 to-teal-500/25 rounded-full blur-3xl animate-pulse delay-2000"></div>
        
        {/* Additional floating elements */}
        <div className="absolute top-1/4 right-1/3 w-20 h-20 bg-gradient-to-br from-emerald-400/20 to-green-500/20 rounded-full blur-2xl animate-bounce delay-1500"></div>
        <div className="absolute bottom-1/3 left-1/4 w-28 h-28 bg-gradient-to-br from-rose-400/20 to-red-500/20 rounded-full blur-2xl animate-pulse delay-3000"></div>
        
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-[0.015]">
          <div className="w-full h-full" style={{
            backgroundImage: `
              linear-gradient(rgba(59, 130, 246, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(59, 130, 246, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px'
          }}></div>
        </div>
        
        {/* Animated floating particles */}
        <div className="absolute top-32 left-1/5 w-2 h-2 bg-blue-400/40 rounded-full animate-ping delay-300"></div>
        <div className="absolute top-48 right-1/4 w-1 h-1 bg-purple-400/50 rounded-full animate-ping delay-800"></div>
        <div className="absolute bottom-64 left-1/6 w-1.5 h-1.5 bg-cyan-400/40 rounded-full animate-ping delay-1400"></div>
        <div className="absolute bottom-48 right-1/3 w-2 h-2 bg-indigo-400/40 rounded-full animate-ping delay-2200"></div>
        <div className="absolute top-2/3 left-2/3 w-1 h-1 bg-emerald-400/50 rounded-full animate-ping delay-2800"></div>
      </div>
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              Liên hệ với chúng tôi
            </h1>
            <p className="text-xl text-white/90 max-w-3xl mx-auto">
              Chúng tôi luôn sẵn sàng lắng nghe và hỗ trợ bạn. Hãy cho chúng tôi
              biết câu hỏi, góp ý hoặc bất kỳ điều gì bạn muốn chia sẻ.
            </p>
          </div>
        </div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Contact Info - Enhanced */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          {contactInfo.map((info, index) => {
            const Icon = info.icon;
            const gradients = [
              'from-blue-500 to-cyan-500',
              'from-emerald-500 to-teal-500', 
              'from-purple-500 to-pink-500',
              'from-orange-500 to-red-500'
            ];
            const bgGradients = [
              'from-blue-50 to-cyan-50',
              'from-emerald-50 to-teal-50',
              'from-purple-50 to-pink-50', 
              'from-orange-50 to-red-50'
            ];
            
            return (
              <div
                key={index}
                className="contact-card group bg-white rounded-2xl shadow-xl border border-gray-100 p-8 text-center cursor-pointer transform transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl relative overflow-hidden"
              >
                {/* Background gradient on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${bgGradients[index]} opacity-0 group-hover:opacity-100 transition-opacity duration-500`}></div>
                
                <div className="relative z-10">
                  {/* Enhanced gradient icon */}
                  <div className="relative mb-6">
                    <div className={`w-16 h-16 bg-gradient-to-br ${gradients[index]} rounded-2xl mx-auto flex items-center justify-center shadow-xl group-hover:shadow-2xl transition-all duration-500 group-hover:rotate-12 group-hover:scale-110`}>
                      <Icon className="w-8 h-8 text-white group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    {/* Glow effect */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${gradients[index]} rounded-2xl blur-xl scale-125 opacity-0 group-hover:opacity-30 transition-opacity duration-500`}></div>
                  </div>
                  
                  <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-indigo-600 transition-colors duration-300" style={{fontFamily: 'Poppins, sans-serif'}}>
                    {info.title}
                  </h3>
                  
                  <p className="text-indigo-600 font-semibold mb-2 text-lg group-hover:text-indigo-700 transition-colors duration-300">
                    {info.content}
                  </p>
                  
                  <p className="text-gray-600 leading-relaxed group-hover:text-gray-700 transition-colors duration-300">
                    {info.description}
                  </p>
                  
                  {/* Animated underline */}
                  <div className={`mt-4 w-full h-1 bg-gradient-to-r ${gradients[index]} rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-center`}></div>
                  
                  {/* Floating sparkle on hover */}
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                    <div className={`w-4 h-4 bg-gradient-to-br ${gradients[index]} rounded-full animate-ping`}></div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Google Maps Section */}
        <div className="mb-16">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4" style={{fontFamily: 'Poppins, sans-serif'}}>
              Tìm chúng tôi
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Văn phòng của chúng tôi tọa lạc tại trung tâm thành phố, dễ dàng tiếp cận bằng nhiều phương tiện giao thông
            </p>
          </div>
          
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-2 overflow-hidden">
            <div className="relative h-96 rounded-xl overflow-hidden">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3919.6306778690805!2d106.69652831476295!3d10.762622992323204!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x31752f1c06f4e1dd%3A0x43900f1d4539aa9d!2sHo%20Chi%20Minh%20City%2C%20Vietnam!5e0!3m2!1sen!2s!4v1635000000000!5m2!1sen!2s"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="filter hover:contrast-110 transition-all duration-300"
              ></iframe>
              
              {/* Map overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none"></div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Contact Form */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Gửi tin nhắn
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="name"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Họ tên *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-none transition-all duration-300 hover:border-gray-300 hover:shadow-md placeholder-gray-400"
                    placeholder="Nhập họ tên của bạn"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Email *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-none transition-all duration-300 hover:border-gray-300 hover:shadow-md placeholder-gray-400"
                    placeholder="Nhập email của bạn"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="subject"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Chủ đề *
                </label>
                <select
                  id="subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-none transition-all duration-300 hover:border-gray-300 hover:shadow-md"
                >
                  <option value="">Chọn chủ đề</option>
                  <option value="support">Hỗ trợ kỹ thuật</option>
                  <option value="feedback">Góp ý / Phản hồi</option>
                  <option value="business">Hợp tác kinh doanh</option>
                  <option value="bug">Báo cáo lỗi</option>
                  <option value="other">Khác</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="message"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Tin nhắn *
                </label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows={6}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-none transition-all duration-300 hover:border-gray-300 hover:shadow-md placeholder-gray-400 resize-none"
                  placeholder="Nhập tin nhắn của bạn..."
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="group w-full relative bg-gradient-to-r from-indigo-600 via-blue-600 to-purple-600 text-white py-4 px-8 rounded-xl font-bold text-lg shadow-xl hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-500 transform hover:scale-105 hover:-translate-y-1 overflow-hidden"
              >
                {/* Animated background */}
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                
                {/* Shimmer effect */}
                <div className="absolute inset-0 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-full group-hover:translate-x-[-200%] transition-transform duration-700"></div>
                
                <div className="relative z-10 flex items-center justify-center">
                  {isSubmitting ? (
                    <div className="flex items-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                      <span className="animate-pulse">Đang gửi...</span>
                    </div>
                  ) : (
                    <>
                      <PaperAirplaneIcon className="w-6 h-6 mr-3 group-hover:rotate-12 group-hover:translate-x-1 transition-transform duration-300" />
                      <span>Gửi tin nhắn</span>
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full opacity-0 group-hover:opacity-100 animate-ping transition-opacity duration-300"></div>
                    </>
                  )}
                </div>
                
                {/* Glow effect */}
                <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-400 to-purple-400 blur-xl scale-110 opacity-0 group-hover:opacity-30 transition-opacity duration-500"></div>
              </button>
            </form>
          </div>

          {/* FAQ Section - Enhanced Accordion */}
          <div>
            <div className="text-center mb-8">
              <div className="inline-block mb-4">
                <span className="px-4 py-2 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-full text-sm font-semibold text-indigo-700">
                  ❓ FAQ
                </span>
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2" style={{fontFamily: 'Poppins, sans-serif'}}>
                Câu hỏi thường gặp
              </h2>
              <p className="text-gray-600">Tìm câu trả lời nhanh chóng cho các thắc mắc của bạn</p>
            </div>

            <div className="space-y-4">
              {faqs.map((faq, index) => (
                <div
                  key={index}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden transform transition-all duration-300 hover:shadow-xl"
                >
                  <button
                    onClick={() => toggleFAQ(index)}
                    className="w-full px-6 py-5 text-left flex items-center justify-between hover:bg-gray-50 transition-colors duration-200"
                  >
                    <h3 className="text-lg font-bold text-gray-900 pr-4" style={{fontFamily: 'Poppins, sans-serif'}}>
                      {faq.question}
                    </h3>
                    <div className="flex-shrink-0">
                      {openFAQ === index ? (
                        <ChevronUpIcon className="w-6 h-6 text-indigo-600 transform transition-transform duration-300" />
                      ) : (
                        <ChevronDownIcon className="w-6 h-6 text-gray-400 transform transition-transform duration-300 hover:text-indigo-600" />
                      )}
                    </div>
                  </button>
                  
                  {/* Animated content */}
                  <div className={`overflow-hidden transition-all duration-500 ease-in-out ${
                    openFAQ === index 
                      ? 'max-h-96 opacity-100' 
                      : 'max-h-0 opacity-0'
                  }`}>
                    <div className="px-6 pb-5">
                      <div className="border-t border-gray-100 pt-4">
                        <p className="text-gray-600 leading-relaxed text-base">
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Additional Help */}
            <div className="mt-8 bg-blue-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Cần hỗ trợ khẩn cấp?
              </h3>
              <p className="text-gray-600 mb-4">
                Nếu bạn gặp vấn đề khẩn cấp cần hỗ trợ ngay lập tức, hãy liên hệ
                với chúng tôi qua:
              </p>
              <div className="space-y-2">
                <div className="flex items-center">
                  <PhoneIcon className="w-4 h-4 text-blue-600 mr-2" />
                  <span className="text-blue-600 font-medium">
                    Hotline: +84 123 456 789
                  </span>
                </div>
                <div className="flex items-center">
                  <EnvelopeIcon className="w-4 h-4 text-blue-600 mr-2" />
                  <span className="text-blue-600 font-medium">
                    Email: support@webdocsach.com
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Professional Footer */}
      <footer className="relative bg-gradient-to-br from-gray-900 via-blue-900 to-indigo-900 text-white py-16 mt-20">
        {/* Animated top border */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-cyan-500 animate-pulse"></div>
        
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-20 h-20 border border-white/20 rounded-full"></div>
          <div className="absolute bottom-10 right-10 w-16 h-16 border border-white/20 rounded-full"></div>
          <div className="absolute top-1/2 left-1/4 w-12 h-12 border border-white/20 rounded-full"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            
            {/* Brand Section */}
            <div className="text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mr-3 shadow-xl">
                  <span className="text-white font-bold text-lg">B</span>
                </div>
                <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                  BookMind AI
                </h3>
              </div>
              <p className="text-gray-300 leading-relaxed mb-6">
                Nền tảng đọc sách thông minh với trí tuệ nhân tạo. 
                Khám phá tri thức, kết nối cộng đồng.
              </p>
              
              {/* Social Media */}
              <div className="flex items-center justify-center md:justify-start gap-4">
                <a 
                  href="#" 
                  className="group w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center hover:bg-blue-500 transition-all duration-300 transform hover:scale-110"
                >
                  <FacebookIcon className="w-5 h-5 text-gray-300 group-hover:text-white transition-colors duration-300" />
                </a>
                <a 
                  href="#" 
                  className="group w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center hover:bg-blue-400 transition-all duration-300 transform hover:scale-110"
                >
                  <TwitterIcon className="w-5 h-5 text-gray-300 group-hover:text-white transition-colors duration-300" />
                </a>
                <a 
                  href="#" 
                  className="group w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center hover:bg-blue-600 transition-all duration-300 transform hover:scale-110"
                >
                  <LinkedinIcon className="w-5 h-5 text-gray-300 group-hover:text-white transition-colors duration-300" />
                </a>
                <a 
                  href="#" 
                  className="group w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center hover:bg-pink-500 transition-all duration-300 transform hover:scale-110"
                >
                  <InstagramIcon className="w-5 h-5 text-gray-300 group-hover:text-white transition-colors duration-300" />
                </a>
              </div>
            </div>
            
            {/* Contact Info */}
            <div className="text-center md:text-left">
              <h4 className="text-xl font-bold text-white mb-6">Thông tin liên hệ</h4>
              <div className="space-y-4">
                <div className="flex items-center justify-center md:justify-start gap-3">
                  <EnvelopeIcon className="w-5 h-5 text-blue-400 flex-shrink-0" />
                  <span className="text-gray-300">contact@webdocsach.com</span>
                </div>
                <div className="flex items-center justify-center md:justify-start gap-3">
                  <PhoneIcon className="w-5 h-5 text-green-400 flex-shrink-0" />
                  <span className="text-gray-300">+84 123 456 789</span>
                </div>
                <div className="flex items-center justify-center md:justify-start gap-3">
                  <MapPinIcon className="w-5 h-5 text-red-400 flex-shrink-0" />
                  <span className="text-gray-300">123 Đường ABC, Quận 1, TP.HCM</span>
                </div>
              </div>
            </div>
            
            {/* Newsletter */}
            <div className="text-center md:text-left">
              <h4 className="text-xl font-bold text-white mb-6">Đăng ký nhận tin</h4>
              <p className="text-gray-300 mb-6 leading-relaxed">
                Nhận thông báo về sách mới, tính năng mới và ưu đãi đặc biệt.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="email"
                  placeholder="Nhập email của bạn"
                  className="flex-1 px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 focus:outline-none transition-all duration-300"
                />
                <button className="bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-purple-700 transition-all duration-300 transform hover:scale-105 shadow-lg">
                  Đăng ký
                </button>
              </div>
            </div>
            
          </div>
          
          {/* Bottom Section */}
          <div className="border-t border-white/20 mt-12 pt-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-center md:text-left">
                <p className="text-gray-300">
                  © 2025 <span className="font-semibold text-blue-400">BookMind AI</span>. Mọi quyền được bảo lưu.
                </p>
              </div>
              
              <div className="flex items-center gap-6">
                <a href="/terms" className="text-gray-300 hover:text-blue-400 transition-colors duration-300 text-sm">
                  Điều khoản
                </a>
                <span className="text-gray-500">•</span>
                <a href="/privacy" className="text-gray-300 hover:text-blue-400 transition-colors duration-300 text-sm">
                  Bảo mật
                </a>
                <span className="text-gray-500">•</span>
                <a href="/cookies" className="text-gray-300 hover:text-blue-400 transition-colors duration-300 text-sm">
                  Cookies
                </a>
              </div>
            </div>
          </div>
          
        </div>
      </footer>
    </div>
  );
};

export default Contact;
