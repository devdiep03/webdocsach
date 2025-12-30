import React from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheckIcon,
  EyeIcon,
  LockClosedIcon,
  ServerIcon,
  UserIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";

const Privacy = () => {
  const dataTypes = [
    {
      icon: UserIcon,
      title: "Thông tin cá nhân",
      items: ["Họ tên", "Email", "Số điện thoại", "Địa chỉ (nếu có)"],
    },
    {
      icon: EyeIcon,
      title: "Dữ liệu sử dụng",
      items: [
        "Lịch sử đọc sách",
        "Sở thích đọc",
        "Tiến độ đọc",
        "Đánh giá và bình luận",
      ],
    },
    {
      icon: ServerIcon,
      title: "Thông tin kỹ thuật",
      items: [
        "Địa chỉ IP",
        "Loại thiết bị",
        "Trình duyệt",
        "Thời gian truy cập",
      ],
    },
  ];

  const securityMeasures = [
    {
      icon: LockClosedIcon,
      title: "Mã hóa dữ liệu",
      description:
        "Tất cả dữ liệu được mã hóa bằng chuẩn SSL/TLS khi truyền tải và AES-256 khi lưu trữ.",
    },
    {
      icon: ShieldCheckIcon,
      title: "Kiểm soát truy cập",
      description:
        "Chỉ những nhân viên được ủy quyền mới có thể truy cập dữ liệu người dùng với mục đích hỗ trợ.",
    },
    {
      icon: ServerIcon,
      title: "Sao lưu bảo mật",
      description:
        "Dữ liệu được sao lưu định kỳ và lưu trữ tại các server có tính bảo mật cao.",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <ShieldCheckIcon className="w-8 h-8 text-green-600" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Chính sách bảo mật
            </h1>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Chúng tôi cam kết bảo vệ quyền riêng tư và dữ liệu cá nhân của
              bạn. Tài liệu này giải thích cách chúng tôi thu thập, sử dụng và
              bảo vệ thông tin của bạn.
            </p>
            <p className="text-sm text-gray-500 mt-4">
              Cập nhật lần cuối: 19 tháng 9, 2025
            </p>
          </div>
        </div>
      </div>

      {/* Quick Overview */}
      <div className="bg-green-50 border-b border-green-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6 text-center">
            Cam kết của chúng tôi
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <ShieldCheckIcon className="w-12 h-12 text-green-600 mx-auto mb-3" />
              <h3 className="font-semibold text-gray-900 mb-2">
                Bảo mật tuyệt đối
              </h3>
              <p className="text-sm text-gray-600">
                Dữ liệu của bạn được bảo vệ bằng công nghệ mã hóa tiên tiến
              </p>
            </div>
            <div className="text-center">
              <EyeIcon className="w-12 h-12 text-blue-600 mx-auto mb-3" />
              <h3 className="font-semibold text-gray-900 mb-2">Minh bạch</h3>
              <p className="text-sm text-gray-600">
                Chúng tôi luôn công khai về cách sử dụng dữ liệu của bạn
              </p>
            </div>
            <div className="text-center">
              <UserIcon className="w-12 h-12 text-purple-600 mx-auto mb-3" />
              <h3 className="font-semibold text-gray-900 mb-2">
                Quyền kiểm soát
              </h3>
              <p className="text-sm text-gray-600">
                Bạn có toàn quyền quản lý và xóa dữ liệu cá nhân
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Data Collection */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
          <div className="p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Thông tin chúng tôi thu thập
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {dataTypes.map((type, index) => {
                const Icon = type.icon;
                return (
                  <div
                    key={index}
                    className="border border-gray-200 rounded-lg p-6"
                  >
                    <div className="flex items-center mb-4">
                      <Icon className="w-6 h-6 text-blue-600 mr-3" />
                      <h3 className="font-semibold text-gray-900">
                        {type.title}
                      </h3>
                    </div>
                    <ul className="space-y-2">
                      {type.items.map((item, itemIndex) => (
                        <li
                          key={itemIndex}
                          className="text-sm text-gray-600 flex items-center"
                        >
                          <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mr-2"></div>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            <div className="bg-blue-50 rounded-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-3">
                Mục đích thu thập
              </h3>
              <ul className="space-y-2 text-gray-700">
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span>Cung cấp và cải thiện dịch vụ đọc sách</span>
                </li>
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span>Gợi ý sách phù hợp với sở thích của bạn</span>
                </li>
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span>Hỗ trợ kỹ thuật và chăm sóc khách hàng</span>
                </li>
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span>Phân tích để cải thiện chất lượng platform</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Data Usage */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
          <div className="p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Cách chúng tôi sử dụng thông tin
            </h2>

            <div className="space-y-6">
              <div className="border-l-4 border-blue-500 pl-6">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Cá nhân hóa trải nghiệm
                </h3>
                <p className="text-gray-600">
                  Sử dụng lịch sử đọc và sở thích để gợi ý sách phù hợp, tùy
                  chỉnh giao diện và nội dung hiển thị.
                </p>
              </div>

              <div className="border-l-4 border-green-500 pl-6">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Cải thiện dịch vụ
                </h3>
                <p className="text-gray-600">
                  Phân tích hành vi sử dụng để tối ưu hóa tính năng, sửa lỗi và
                  phát triển các tính năng mới.
                </p>
              </div>

              <div className="border-l-4 border-purple-500 pl-6">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Trợ lý AI thông minh
                </h3>
                <p className="text-gray-600">
                  Huấn luyện và cải thiện khả năng của AI để đưa ra gợi ý chính
                  xác và hữu ích hơn.
                </p>
              </div>

              <div className="border-l-4 border-orange-500 pl-6">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Liên lạc và hỗ trợ
                </h3>
                <p className="text-gray-600">
                  Gửi thông báo quan trọng, cập nhật dịch vụ và hỗ trợ giải
                  quyết vấn đề kỹ thuật.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Security Measures */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
          <div className="p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Biện pháp bảo mật
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              {securityMeasures.map((measure, index) => {
                const Icon = measure.icon;
                return (
                  <div key={index} className="text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                      <Icon className="w-8 h-8 text-gray-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-2">
                      {measure.title}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {measure.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-6">
              <h3 className="font-semibold text-red-800 mb-3">
                Cam kết không chia sẻ
              </h3>
              <p className="text-red-700">
                Chúng tôi cam kết không bán, cho thuê hoặc chia sẻ thông tin cá
                nhân của bạn cho bên thứ ba vì mục đích thương mại. Thông tin
                chỉ được chia sẻ trong các trường hợp:
              </p>
              <ul className="mt-3 space-y-1 text-red-700">
                <li>• Khi có yêu cầu từ cơ quan pháp luật có thẩm quyền</li>
                <li>• Để bảo vệ quyền lợi và an toàn của người dùng khác</li>
                <li>• Khi có sự đồng ý rõ ràng từ phía bạn</li>
              </ul>
            </div>
          </div>
        </div>

        {/* User Rights */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
          <div className="p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Quyền của người dùng
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="font-semibold text-gray-900 mb-4">
                  Quyền truy cập và kiểm soát
                </h3>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <div className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                    <span className="text-gray-700">
                      Xem và chỉnh sửa thông tin cá nhân
                    </span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                    <span className="text-gray-700">
                      Tải xuống dữ liệu của bạn
                    </span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                    <span className="text-gray-700">
                      Xóa tài khoản và dữ liệu
                    </span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                    <span className="text-gray-700">
                      Hạn chế việc xử lý dữ liệu
                    </span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-4">
                  Cách thực hiện quyền
                </h3>
                <div className="space-y-3">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-1">
                      Trong tài khoản
                    </h4>
                    <p className="text-sm text-gray-600">
                      Truy cập phần "Cài đặt" &gt; "Quyền riêng tư" để quản lý
                      dữ liệu
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-1">
                      Liên hệ hỗ trợ
                    </h4>
                    <p className="text-sm text-gray-600">
                      Gửi email đến privacy@webdocsach.com để được hỗ trợ
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-1">
                      Thời gian xử lý
                    </h4>
                    <p className="text-sm text-gray-600">
                      Các yêu cầu sẽ được xử lý trong vòng 30 ngày
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Cookies */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
          <div className="p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Sử dụng Cookies
            </h2>

            <div className="prose prose-gray max-w-none">
              <p className="text-gray-700 mb-4">
                Chúng tôi sử dụng cookies và các công nghệ tương tự để cải thiện
                trải nghiệm người dùng:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Cookies cần thiết
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">
                    Để website hoạt động bình thường và đảm bảo tính bảo mật.
                  </p>
                  <div className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded inline-block">
                    Không thể tắt
                  </div>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Cookies phân tích
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">
                    Để hiểu cách người dùng tương tác và cải thiện dịch vụ.
                  </p>
                  <div className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded inline-block">
                    Có thể tắt
                  </div>
                </div>
              </div>

              <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>Quản lý cookies:</strong> Bạn có thể điều chỉnh cài
                  đặt cookies trong trình duyệt hoặc phần "Cài đặt" trong tài
                  khoản của mình.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact and Updates */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Liên hệ và cập nhật
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="font-semibold text-gray-900 mb-4">
                  Liên hệ về quyền riêng tư
                </h3>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center">
                    <span className="font-medium text-gray-900 w-20">
                      Email:
                    </span>
                    <span className="text-blue-600">
                      privacy@webdocsach.com
                    </span>
                  </div>
                  <div className="flex items-center">
                    <span className="font-medium text-gray-900 w-20">
                      Điện thoại:
                    </span>
                    <span className="text-gray-700">+84 123 456 789</span>
                  </div>
                  <div className="flex items-start">
                    <span className="font-medium text-gray-900 w-20 mt-1">
                      Địa chỉ:
                    </span>
                    <span className="text-gray-700">
                      123 Đường ABC, Quận 1, TP.HCM
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-4">
                  Cập nhật chính sách
                </h3>
                <p className="text-gray-700 text-sm mb-4">
                  Chúng tôi có thể cập nhật chính sách bảo mật này theo thời
                  gian. Những thay đổi quan trọng sẽ được thông báo qua:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mr-2"></div>
                    <span className="text-gray-700">Email thông báo</span>
                  </li>
                  <li className="flex items-center">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mr-2"></div>
                    <span className="text-gray-700">
                      Thông báo trên website
                    </span>
                  </li>
                  <li className="flex items-center">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mr-2"></div>
                    <span className="text-gray-700">Popup trong ứng dụng</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">
                    Tài liệu liên quan
                  </h4>
                  <p className="text-sm text-gray-600">
                    Xem thêm các chính sách khác
                  </p>
                </div>
                <div className="flex space-x-4">
                  <Link
                    to="/terms"
                    className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                  >
                    <DocumentTextIcon className="w-4 h-4 mr-2" />
                    Điều khoản sử dụng
                  </Link>
                  <Link
                    to="/contact"
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    Liên hệ hỗ trợ
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Privacy;
