import React from "react";
import {
  BookOpenIcon,
  UserGroupIcon,
  AcademicCapIcon,
  HeartIcon,
  SparklesIcon,
  GlobeAltIcon,
} from "@heroicons/react/24/outline";

const About = () => {
  const features = [
    {
      icon: BookOpenIcon,
      title: "Thư viện phong phú",
      description:
        "Hàng nghìn cuốn sách thuộc nhiều thể loại khác nhau từ kỹ năng sống đến công nghệ.",
    },
    {
      icon: SparklesIcon,
      title: "AI thông minh",
      description:
        "Trợ lý AI giúp gợi ý sách phù hợp và trả lời câu hỏi về nội dung sách.",
    },
    {
      icon: AcademicCapIcon,
      title: "Học tập hiệu quả",
      description:
        "Theo dõi tiến độ đọc, tạo ghi chú và tóm tắt để tối ưu quá trình học tập.",
    },
    {
      icon: UserGroupIcon,
      title: "Cộng đồng sôi động",
      description:
        "Kết nối với những người yêu sách, chia sẻ trải nghiệm và khám phá cùng nhau.",
    },
  ];

  const team = [
    {
      name: "Nguyễn Văn A",
      role: "Founder & CEO",
      description:
        "Tâm huyết với việc phổ biến văn hóa đọc và ứng dụng AI trong giáo dục.",
    },
    {
      name: "Trần Thị B",
      role: "CTO",
      description:
        "Chuyên gia AI với 10+ năm kinh nghiệm phát triển sản phẩm công nghệ.",
    },
    {
      name: "Lê Văn C",
      role: "Head of Content",
      description:
        "Chuyên gia nội dung với đam mê sưu tầm và biên tập sách hay.",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50" style={{fontFamily: 'Inter, Poppins, sans-serif'}}>
      {/* Hero Section - Redesigned */}
      <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700 text-white relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0">
          <div className="absolute top-10 left-10 w-32 h-32 bg-white/10 rounded-full blur-2xl animate-pulse"></div>
          <div className="absolute bottom-20 right-20 w-40 h-40 bg-purple-300/20 rounded-full blur-3xl animate-pulse" style={{animationDelay: '2s'}}></div>
          <div className="absolute top-1/2 left-1/3 w-24 h-24 bg-cyan-300/15 rounded-full blur-2xl animate-pulse" style={{animationDelay: '4s'}}></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 relative">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            {/* Left: Illustration */}
            <div className="flex justify-center lg:justify-start order-2 lg:order-1">
              <div className="relative">
                {/* Main illustration container */}
                <div className="w-80 h-80 bg-gradient-to-br from-white/10 to-white/5 rounded-3xl backdrop-blur-lg border border-white/20 flex items-center justify-center relative shadow-2xl">
                  
                  {/* Glow effect */}
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-400/30 to-purple-400/30 rounded-3xl blur-xl scale-110"></div>
                  
                  {/* Central AI + Book icon */}
                  <div className="relative z-10">
                    <div className="w-32 h-32 bg-gradient-to-br from-white/90 to-white/70 rounded-2xl flex items-center justify-center mb-6 shadow-xl transform hover:scale-110 transition-transform duration-500">
                      <BookOpenIcon className="w-16 h-16 text-indigo-600" />
                    </div>
                    
                    {/* Floating elements around */}
                    <div className="absolute -top-8 -left-8 w-12 h-12 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-xl flex items-center justify-center shadow-lg animate-bounce">
                      <SparklesIcon className="w-6 h-6 text-white" />
                    </div>
                    
                    <div className="absolute -top-4 -right-12 w-8 h-8 bg-gradient-to-br from-pink-400 to-purple-500 rounded-full flex items-center justify-center shadow-lg animate-bounce" style={{animationDelay: '1s'}}>
                      <HeartIcon className="w-4 h-4 text-white" />
                    </div>
                    
                    <div className="absolute -bottom-6 -right-8 w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-lg flex items-center justify-center shadow-lg animate-bounce" style={{animationDelay: '2s'}}>
                      <UserGroupIcon className="w-5 h-5 text-white" />
                    </div>
                    
                    <div className="absolute -bottom-8 left-8 w-6 h-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg animate-bounce" style={{animationDelay: '0.5s'}}>
                      <AcademicCapIcon className="w-3 h-3 text-white" />
                    </div>
                  </div>
                  
                  {/* Orbit rings */}
                  <div className="absolute inset-8 border border-white/20 rounded-full animate-spin" style={{animationDuration: '20s'}}></div>
                  <div className="absolute inset-16 border border-white/10 rounded-full animate-spin" style={{animationDuration: '15s', animationDirection: 'reverse'}}></div>
                </div>
              </div>
            </div>

            {/* Right: Content */}
            <div className="text-center lg:text-left order-1 lg:order-2">
              <div className="inline-block mb-6">
                <div className="px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full text-sm font-medium text-white/90">
                  🚀 Nền tảng đọc sách thông minh
                </div>
              </div>
              
              <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight" style={{fontFamily: 'Poppins, sans-serif'}}>
                <span className="block bg-gradient-to-r from-white via-cyan-100 to-blue-100 bg-clip-text text-transparent drop-shadow-2xl">
                  BookMind
                </span>
                <span className="block text-white mt-2 drop-shadow-lg" style={{textShadow: '0 4px 8px rgba(0,0,0,0.3)'}}>
                  AI
                </span>
              </h1>
              
              <p className="text-xl md:text-2xl mb-8 text-white/90 leading-relaxed max-w-lg" style={{fontFamily: 'Inter, sans-serif'}}>
                Khám phá tri thức với sức mạnh của trí tuệ nhân tạo
              </p>
              
              <p className="text-lg text-white/80 mb-10 leading-relaxed max-w-xl">
                Trải nghiệm đọc sách hoàn toàn mới với AI thông minh, 
                gợi ý cá nhân hóa và cộng đồng tri thức sôi động.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <button className="group relative bg-white text-indigo-600 px-8 py-4 rounded-2xl font-bold text-lg shadow-2xl hover:shadow-white/20 transition-all duration-300 transform hover:scale-105 overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <span className="relative z-10 group-hover:text-white transition-colors duration-300">
                    🚀 Khám phá ngay
                  </span>
                </button>
                
                <button className="group border-2 border-white/30 text-white px-8 py-4 rounded-2xl font-semibold text-lg backdrop-blur-sm hover:bg-white/10 transition-all duration-300 transform hover:scale-105">
                  <span className="flex items-center justify-center gap-2">
                    <BookOpenIcon className="w-5 h-5 group-hover:rotate-12 transition-transform duration-300" />
                    Tìm hiểu thêm
                  </span>
                </button>
              </div>
            </div>
            
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Mission Section - Redesigned */}
        <div className="bg-white py-20 mb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              
              {/* Left: Illustration */}
              <div className="flex justify-center lg:justify-start">
                <div className="relative">
                  {/* Background blur effect */}
                  <div className="absolute inset-0 bg-gradient-to-br from-indigo-100 via-purple-50 to-blue-100 rounded-3xl blur-xl scale-110 opacity-50"></div>
                  
                  {/* Main content */}
                  <div className="relative bg-gradient-to-br from-gray-50 to-white rounded-3xl p-12 shadow-2xl border border-gray-100">
                    {/* Central illustration */}
                    <div className="text-center mb-8">
                      <div className="w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mx-auto mb-6 flex items-center justify-center shadow-xl transform hover:rotate-12 transition-transform duration-500">
                        <BookOpenIcon className="w-12 h-12 text-white" />
                      </div>
                      
                      {/* Floating elements */}
                      <div className="relative">
                        <div className="absolute -top-8 -left-12 w-8 h-8 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full animate-bounce flex items-center justify-center">
                          <SparklesIcon className="w-4 h-4 text-white" />
                        </div>
                        <div className="absolute -top-4 right-8 w-6 h-6 bg-gradient-to-br from-pink-400 to-purple-500 rounded-lg animate-bounce flex items-center justify-center" style={{animationDelay: '1s'}}>
                          <HeartIcon className="w-3 h-3 text-white" />
                        </div>
                        <div className="absolute bottom-0 -right-8 w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl animate-bounce flex items-center justify-center" style={{animationDelay: '2s'}}>
                          <UserGroupIcon className="w-5 h-5 text-white" />
                        </div>
                      </div>
                    </div>
                    
                    {/* Mission visualization */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                          <span className="text-white font-bold text-sm">AI</span>
                        </div>
                        <span className="text-gray-700 font-medium">Trí tuệ nhân tạo</span>
                      </div>
                      
                      <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-100">
                        <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                          <BookOpenIcon className="w-4 h-4 text-white" />
                        </div>
                        <span className="text-gray-700 font-medium">Kho sách phong phú</span>
                      </div>
                      
                      <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-100">
                        <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center">
                          <UserGroupIcon className="w-4 h-4 text-white" />
                        </div>
                        <span className="text-gray-700 font-medium">Cộng đồng tri thức</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Content */}
              <div>
                <div className="mb-8">
                  <div className="inline-block mb-4">
                    <span className="px-4 py-2 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-full text-sm font-semibold text-indigo-700">
                      ✨ Sứ mệnh của chúng tôi
                    </span>
                  </div>
                  
                  <h2 className="text-4xl md:text-5xl font-black text-gray-900 mb-6 leading-tight" style={{fontFamily: 'Poppins, sans-serif'}}>
                    Sứ mệnh của 
                    <span className="block">
                      chúng tôi
                      {/* Gradient underline */}
                      <div className="w-32 h-1 bg-gradient-to-r from-indigo-500 to-purple-600 mt-2 rounded-full"></div>
                    </span>
                  </h2>
                </div>
                
                <div className="space-y-6 text-lg leading-relaxed">
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-white font-bold">🚀</span>
                    </div>
                    <p className="text-gray-700">
                      <strong className="text-gray-900">Mang đến nền tảng đọc sách hiện đại</strong> - 
                      Kết hợp công nghệ AI tiên tiến với trải nghiệm người dùng tối ưu.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-white font-bold">💡</span>
                    </div>
                    <p className="text-gray-700">
                      <strong className="text-gray-900">Biến đọc sách thành trải nghiệm thú vị</strong> - 
                      Với gợi ý thông minh, phân tích nội dung và tương tác AI.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-white font-bold">🌍</span>
                    </div>
                    <p className="text-gray-700">
                      <strong className="text-gray-900">Dễ tiếp cận cho mọi người</strong> - 
                      Xây dựng cộng đồng tri thức mở, chia sẻ và học hỏi cùng nhau.
                    </p>
                  </div>
                </div>
                
                <div className="mt-8 p-6 bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 rounded-2xl border border-indigo-100">
                  <p className="text-gray-600 italic text-lg leading-relaxed">
                    "Chúng tôi tin rằng tri thức là sức mạnh, và AI sẽ giúp mở khóa tiềm năng vô hạn 
                    của việc học hỏi qua sách."
                  </p>
                </div>
              </div>
              
            </div>
          </div>
        </div>

        {/* Core Values Section - Keep as is for now */}
        <div className="mb-16">
          <div className="text-center mb-12">
            {/* Redesigned Core Values Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              
              {/* Đam mê Card */}
              <div className="group bg-white rounded-3xl p-8 shadow-2xl border border-gray-100 hover:shadow-3xl transform hover:scale-105 hover:-translate-y-2 transition-all duration-500 relative overflow-hidden">
                {/* Background gradient on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-pink-50 via-red-50 to-orange-50 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                
                <div className="relative z-10 text-center">
                  {/* Icon with glow effect */}
                  <div className="relative mb-6">
                    <div className="w-20 h-20 bg-gradient-to-br from-pink-500 via-red-500 to-orange-500 rounded-2xl mx-auto flex items-center justify-center shadow-xl group-hover:shadow-pink-500/50 transition-all duration-500 group-hover:rotate-12 group-hover:scale-110">
                      <HeartIcon className="w-10 h-10 text-white group-hover:animate-pulse" />
                    </div>
                    {/* Glow ring */}
                    <div className="absolute inset-0 bg-gradient-to-br from-pink-400 to-red-400 rounded-2xl blur-xl scale-125 opacity-0 group-hover:opacity-30 transition-opacity duration-500"></div>
                  </div>
                  
                  <h3 className="text-2xl font-bold text-gray-900 mb-4 group-hover:text-pink-600 transition-colors duration-300" style={{fontFamily: 'Poppins, sans-serif'}}>
                    Đam mê
                  </h3>
                  <p className="text-gray-600 leading-relaxed group-hover:text-gray-700 transition-colors duration-300">
                    Yêu thích sách và muốn lan tỏa tình yêu tri thức đến mọi người, 
                    tạo cảm hứng học hỏi không ngừng.
                  </p>
                  
                  {/* Decorative element */}
                  <div className="mt-6 w-16 h-1 bg-gradient-to-r from-pink-400 to-red-400 rounded-full mx-auto scale-x-0 group-hover:scale-x-100 transition-transform duration-500"></div>
                </div>
              </div>

              {/* Chất lượng Card */}
              <div className="group bg-white rounded-3xl p-8 shadow-2xl border border-gray-100 hover:shadow-3xl transform hover:scale-105 hover:-translate-y-2 transition-all duration-500 relative overflow-hidden">
                {/* Background gradient on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                
                <div className="relative z-10 text-center">
                  {/* Icon with glow effect */}
                  <div className="relative mb-6">
                    <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 rounded-2xl mx-auto flex items-center justify-center shadow-xl group-hover:shadow-emerald-500/50 transition-all duration-500 group-hover:rotate-12 group-hover:scale-110">
                      <AcademicCapIcon className="w-10 h-10 text-white group-hover:animate-pulse" />
                    </div>
                    {/* Glow ring */}
                    <div className="absolute inset-0 bg-gradient-to-br from-emerald-400 to-teal-400 rounded-2xl blur-xl scale-125 opacity-0 group-hover:opacity-30 transition-opacity duration-500"></div>
                  </div>
                  
                  <h3 className="text-2xl font-bold text-gray-900 mb-4 group-hover:text-emerald-600 transition-colors duration-300" style={{fontFamily: 'Poppins, sans-serif'}}>
                    Chất lượng
                  </h3>
                  <p className="text-gray-600 leading-relaxed group-hover:text-gray-700 transition-colors duration-300">
                    Cam kết mang đến nội dung chất lượng cao và trải nghiệm người dùng 
                    tốt nhất với công nghệ tiên tiến.
                  </p>
                  
                  {/* Decorative element */}
                  <div className="mt-6 w-16 h-1 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full mx-auto scale-x-0 group-hover:scale-x-100 transition-transform duration-500"></div>
                </div>
              </div>

              {/* Cộng đồng Card */}
              <div className="group bg-white rounded-3xl p-8 shadow-2xl border border-gray-100 hover:shadow-3xl transform hover:scale-105 hover:-translate-y-2 transition-all duration-500 relative overflow-hidden">
                {/* Background gradient on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                
                <div className="relative z-10 text-center">
                  {/* Icon with glow effect */}
                  <div className="relative mb-6">
                    <div className="w-20 h-20 bg-gradient-to-br from-purple-500 via-indigo-500 to-blue-500 rounded-2xl mx-auto flex items-center justify-center shadow-xl group-hover:shadow-purple-500/50 transition-all duration-500 group-hover:rotate-12 group-hover:scale-110">
                      <GlobeAltIcon className="w-10 h-10 text-white group-hover:animate-pulse" />
                    </div>
                    {/* Glow ring */}
                    <div className="absolute inset-0 bg-gradient-to-br from-purple-400 to-indigo-400 rounded-2xl blur-xl scale-125 opacity-0 group-hover:opacity-30 transition-opacity duration-500"></div>
                  </div>
                  
                  <h3 className="text-2xl font-bold text-gray-900 mb-4 group-hover:text-purple-600 transition-colors duration-300" style={{fontFamily: 'Poppins, sans-serif'}}>
                    Cộng đồng
                  </h3>
                  <p className="text-gray-600 leading-relaxed group-hover:text-gray-700 transition-colors duration-300">
                    Xây dựng cộng đồng người yêu sách gắn kết, chia sẻ tri thức 
                    và cùng nhau phát triển.
                  </p>
                  
                  {/* Decorative element */}
                  <div className="mt-6 w-16 h-1 bg-gradient-to-r from-purple-400 to-indigo-400 rounded-full mx-auto scale-x-0 group-hover:scale-x-100 transition-transform duration-500"></div>
                </div>
              </div>
              
            </div>
          </div>
        </div>

        {/* Features Section - Redesigned */}
        <div className="bg-gradient-to-br from-gray-50 to-white py-20 mb-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            
            {/* Section Header */}
            <div className="text-center mb-16">
              <div className="inline-block mb-4">
                <span className="px-4 py-2 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-full text-sm font-semibold text-indigo-700">
                  ⚡ Tính năng vượt trội
                </span>
              </div>
              
              <h2 className="text-4xl md:text-5xl font-black text-gray-900 mb-6" style={{fontFamily: 'Poppins, sans-serif'}}>
                Tính năng 
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">
                  nổi bật
                </span>
              </h2>
              
              <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
                Khám phá những tính năng độc đáo được thiết kế để tối ưu hóa trải nghiệm đọc sách của bạn
              </p>
            </div>
            
            {/* 2x2 Grid Layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                const gradients = [
                  'from-blue-500 to-cyan-500',
                  'from-purple-500 to-pink-500', 
                  'from-emerald-500 to-teal-500',
                  'from-orange-500 to-red-500'
                ];
                const bgGradients = [
                  'from-blue-50 to-cyan-50',
                  'from-purple-50 to-pink-50',
                  'from-emerald-50 to-teal-50', 
                  'from-orange-50 to-red-50'
                ];
                
                return (
                  <div
                    key={index}
                    className="group bg-white rounded-3xl p-8 shadow-xl border border-gray-100 hover:shadow-2xl transition-all duration-500 transform hover:scale-105 hover:-translate-y-1 relative overflow-hidden"
                  >
                    {/* Background gradient on hover */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${bgGradients[index]} opacity-0 group-hover:opacity-100 transition-opacity duration-500`}></div>
                    
                    <div className="relative z-10">
                      {/* Icon */}
                      <div className="relative mb-6">
                        <div className={`w-16 h-16 bg-gradient-to-br ${gradients[index]} rounded-2xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-500 group-hover:rotate-12 group-hover:scale-110`}>
                          <Icon className="w-8 h-8 text-white" />
                        </div>
                        {/* Glow effect */}
                        <div className={`absolute inset-0 bg-gradient-to-br ${gradients[index]} rounded-2xl blur-xl scale-125 opacity-0 group-hover:opacity-20 transition-opacity duration-500`}></div>
                      </div>
                      
                      {/* Content */}
                      <h3 className="text-2xl font-bold text-gray-900 mb-4 group-hover:text-indigo-600 transition-colors duration-300" style={{fontFamily: 'Poppins, sans-serif'}}>
                        {feature.title}
                      </h3>
                      
                      <p className="text-gray-600 leading-relaxed group-hover:text-gray-700 transition-colors duration-300">
                        {feature.description}
                      </p>
                      
                      {/* Animated progress bar */}
                      <div className="mt-6">
                        <div className={`w-full h-1 bg-gradient-to-r ${gradients[index]} rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-700 origin-left`}></div>
                      </div>
                      
                      {/* Floating elements */}
                      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                        <div className={`w-6 h-6 bg-gradient-to-br ${gradients[index]} rounded-full animate-ping`}></div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Call to action */}
            <div className="text-center mt-16">
              <button className="group bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-4 rounded-2xl font-bold text-lg shadow-xl hover:shadow-indigo-500/25 transition-all duration-300 transform hover:scale-105">
                <span className="flex items-center gap-2">
                  <SparklesIcon className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
                  Trải nghiệm ngay
                  <SparklesIcon className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
                </span>
              </button>
            </div>
            
          </div>
        </div>

        {/* Team Section */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
            Đội ngũ của chúng tôi
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {team.map((member, index) => (
              <div
                key={index}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 text-center"
              >
                <div className="w-24 h-24 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <UserGroupIcon className="w-12 h-12 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {member.name}
                </h3>
                <p className="text-blue-600 font-medium mb-3">{member.role}</p>
                <p className="text-gray-600">{member.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Stats Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
            Thành tựu của chúng tôi
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-blue-600 mb-2">
                10,000+
              </div>
              <div className="text-gray-600">Cuốn sách</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-green-600 mb-2">
                50,000+
              </div>
              <div className="text-gray-600">Người dùng</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-purple-600 mb-2">
                1,000,000+
              </div>
              <div className="text-gray-600">Lượt đọc</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-orange-600 mb-2">
                4.8/5
              </div>
              <div className="text-gray-600">Đánh giá</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
