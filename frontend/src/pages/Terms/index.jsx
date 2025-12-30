import React from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheckIcon,
  DocumentTextIcon,
  ScaleIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";

const Terms = () => {
  const sections = [
    {
      title: "1. Chấp nhận điều khoản",
      content: `Bằng việc truy cập và sử dụng website BookMind AI, bạn đồng ý tuân thủ và bị ràng buộc bởi các điều khoản và điều kiện sử dụng được quy định dưới đây. Nếu bạn không đồng ý với bất kỳ phần nào của các điều khoản này, vui lòng không sử dụng dịch vụ của chúng tôi.`,
    },
    {
      title: "2. Mô tả dịch vụ",
      content: `Web Đọc Sách AI là một nền tảng trực tuyến cung cấp:
      • Thư viện sách điện tử đa dạng thể loại
      • Trợ lý AI hỗ trợ đọc sách và gợi ý nội dung
      • Công cụ theo dõi tiến độ đọc và quản lý thư viện cá nhân
      • Tính năng tương tác và chia sẻ với cộng đồng người đọc
      
      Chúng tôi có quyền thay đổi, cập nhật hoặc ngừng cung cấp bất kỳ phần nào của dịch vụ mà không cần thông báo trước.`,
    },
    {
      title: "3. Đăng ký tài khoản",
      content: `Để sử dụng đầy đủ các tính năng, bạn cần tạo tài khoản bằng cách:
      • Cung cấp thông tin chính xác và đầy đủ
      • Chịu trách nhiệm bảo mật thông tin đăng nhập
      • Thông báo ngay cho chúng tôi nếu phát hiện việc sử dụng trái phép
      • Không được chia sẻ tài khoản với người khác
      
      Chúng tôi có quyền từ chối hoặc hủy bỏ tài khoản nếu phát hiện vi phạm điều khoản.`,
    },
    {
      title: "4. Quyền sở hữu trí tuệ",
      content: `Tất cả nội dung trên website bao gồm văn bản, hình ảnh, logo, thiết kế, và phần mềm đều thuộc quyền sở hữu của Web Đọc Sách AI hoặc các đối tác được ủy quyền. Bạn không được:
      • Sao chép, phân phối hoặc sử dụng nội dung cho mục đích thương mại
      • Tạo ra các tác phẩm phái sinh từ nội dung của chúng tôi
      • Sử dụng các công cụ tự động để trích xuất dữ liệu
      • Vi phạm bản quyền của các tác giả và nhà xuất bản`,
    },
    {
      title: "5. Hành vi được chấp nhận",
      content: `Khi sử dụng dịch vụ, bạn cam kết:
      • Tuân thủ pháp luật Việt Nam và quốc tế
      • Không đăng tải nội dung vi phạm bản quyền, không phù hợp hoặc có hại
      • Không làm gián đoạn hoạt động của hệ thống
      • Không sử dụng dịch vụ cho mục đích bất hợp pháp
      • Tôn trọng quyền riêng tư và quan điểm của người dùng khác`,
    },
    {
      title: "6. Thanh toán và hoàn tiền",
      content: `Đối với các dịch vụ trả phí:
      • Giá cả được hiển thị rõ ràng tại thời điểm thanh toán
      • Thanh toán được xử lý an toàn qua các cổng thanh toán uy tín
      • Hoàn tiền chỉ được xử lý trong trường hợp lỗi kỹ thuật từ phía chúng tôi
      • Các gói đăng ký không thể hủy giữa chừng và hoàn tiền
      • Mọi tranh chấp về thanh toán sẽ được giải quyết theo quy định pháp luật`,
    },
    {
      title: "7. Giới hạn trách nhiệm",
      content: `Web Đọc Sách AI sẽ không chịu trách nhiệm cho:
      • Thiệt hại trực tiếp hoặc gián tiếp từ việc sử dụng dịch vụ
      • Mất mát dữ liệu hoặc gián đoạn dịch vụ do sự cố kỹ thuật
      • Nội dung từ bên thứ ba được đưa lên nền tảng
      • Việc sử dụng sai mục đích hoặc vi phạm bản quyền của người dùng
      
      Trách nhiệm tối đa của chúng tôi bị giới hạn bằng số tiền bạn đã thanh toán cho dịch vụ.`,
    },
    {
      title: "8. Chấm dứt dịch vụ",
      content: `Chúng tôi có quyền:
      • Tạm ngừng hoặc chấm dứt tài khoản của bạn nếu vi phạm điều khoản
      • Thay đổi hoặc ngừng cung cấp dịch vụ với thông báo trước hợp lý
      • Xóa nội dung vi phạm chính sách mà không cần thông báo
      
      Bạn có thể chấm dứt sử dụng dịch vụ bất cứ lúc nào bằng cách xóa tài khoản.`,
    },
    {
      title: "9. Thay đổi điều khoản",
      content: `Chúng tôi có quyền cập nhật các điều khoản này theo thời gian. Thay đổi quan trọng sẽ được thông báo qua email hoặc thông báo trên website. Việc tiếp tục sử dụng dịch vụ sau khi có thay đổi đồng nghĩa với việc bạn chấp nhận các điều khoản mới.`,
    },
    {
      title: "10. Luật áp dụng và giải quyết tranh chấp",
      content: `Các điều khoản này được điều chỉnh bởi pháp luật Việt Nam. Mọi tranh chấp phát sinh sẽ được giải quyết thông qua thương lượng. Nếu không thể thương lượng, tranh chấp sẽ được đưa ra Tòa án có thẩm quyền tại Thành phố Hồ Chí Minh.`,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                <DocumentTextIcon className="w-8 h-8 text-blue-600" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Điều khoản sử dụng
            </h1>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Vui lòng đọc kỹ các điều khoản và điều kiện sử dụng dịch vụ Web
              Đọc Sách AI. Bằng việc sử dụng dịch vụ, bạn đồng ý tuân thủ các
              quy định dưới đây.
            </p>
            <p className="text-sm text-gray-500 mt-4">
              Cập nhật lần cuối: 19 tháng 9, 2025
            </p>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="bg-blue-50 border-b border-blue-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/privacy"
              className="flex items-center p-4 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow"
            >
              <ShieldCheckIcon className="w-6 h-6 text-blue-600 mr-3" />
              <div>
                <div className="font-medium text-gray-900">
                  Chính sách bảo mật
                </div>
                <div className="text-sm text-gray-600">
                  Cách chúng tôi bảo vệ dữ liệu
                </div>
              </div>
            </Link>

            <Link
              to="/contact"
              className="flex items-center p-4 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow"
            >
              <UserGroupIcon className="w-6 h-6 text-green-600 mr-3" />
              <div>
                <div className="font-medium text-gray-900">Liên hệ hỗ trợ</div>
                <div className="text-sm text-gray-600">Giải đáp thắc mắc</div>
              </div>
            </Link>

            <div className="flex items-center p-4 bg-white rounded-lg shadow-sm">
              <ScaleIcon className="w-6 h-6 text-purple-600 mr-3" />
              <div>
                <div className="font-medium text-gray-900">Pháp lý</div>
                <div className="text-sm text-gray-600">
                  Tuân thủ pháp luật VN
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-8">
            <div className="prose prose-gray max-w-none">
              {sections.map((section, index) => (
                <div key={index} className="mb-8">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">
                    {section.title}
                  </h2>
                  <div className="text-gray-700 leading-relaxed whitespace-pre-line">
                    {section.content}
                  </div>
                </div>
              ))}
            </div>

            {/* Contact Info */}
            <div className="mt-12 pt-8 border-t border-gray-200">
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Thông tin liên hệ
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="font-medium text-gray-900 mb-1">
                      Công ty:
                    </div>
                    <div className="text-gray-600">
                      BookMind AI Co., Ltd
                    </div>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 mb-1">Email:</div>
                    <div className="text-gray-600">legal@webdocsach.com</div>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 mb-1">
                      Địa chỉ:
                    </div>
                    <div className="text-gray-600">
                      123 Đường ABC, Quận 1, TP.HCM
                    </div>
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 mb-1">
                      Điện thoại:
                    </div>
                    <div className="text-gray-600">+84 123 456 789</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Agreement */}
            <div className="mt-8 p-4 bg-blue-50 rounded-lg">
              <div className="flex items-start">
                <DocumentTextIcon className="w-6 h-6 text-blue-600 mt-1 mr-3 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">
                    Xác nhận đồng ý
                  </h4>
                  <p className="text-sm text-gray-600">
                    Bằng việc tiếp tục sử dụng Web Đọc Sách AI, bạn xác nhận
                    rằng đã đọc, hiểu và đồng ý với tất cả các điều khoản và
                    điều kiện được nêu ở trên.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Terms;
