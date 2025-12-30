import React, { useState } from 'react';import React, { useState } from 'react';import React, { useState } from 'react';import React, { useState } from 'react';import React, { useState } from 'react';import React, { useState } from 'react';



function AdminBookUpload() {

  const [title, setTitle] = useState('');

  const [author, setAuthor] = useState('');const AdminBookUpload = () => {

  const [description, setDescription] = useState('');

  const [loading, setLoading] = useState(false);  const [loading, setLoading] = useState(false);

  const [message, setMessage] = useState('');

  const [formData, setFormData] = useState({const AdminBookUpload = () => {

  const handleSubmit = async (e) => {

    e.preventDefault();    title: '',

    

    if (!title || !author) {    author: '',  const [loading, setLoading] = useState(false);

      setMessage('❌ Vui lòng nhập tên sách và tác giả');

      return;    description: ''

    }

  });  const [formData, setFormData] = useState({const AdminBookUpload = () => {import { toast } from 'react-hot-toast';

    setLoading(true);

    setMessage('⏳ Đang xử lý...');  const [message, setMessage] = useState('');



    try {    title: '',

      const response = await fetch('http://localhost/webdocsach/api/test-books.php', {

        method: 'POST',  const handleChange = (e) => {

        headers: { 'Content-Type': 'application/json' },

        body: JSON.stringify({ title, author, description })    setFormData({    author: '',  const [loading, setLoading] = useState(false);

      });

      ...formData,

      const result = await response.json();

            [e.target.name]: e.target.value    description: ''

      if (result.success) {

        setMessage('✅ Thành công! ID: ' + result.data.book_id);    });

        setTitle('');

        setAuthor('');  };  });  const [bookData, setBookData] = useState({const AdminBookUpload = () => {

        setDescription('');

      } else {

        setMessage('❌ Lỗi: ' + result.message);

      }  const handleSubmit = async (e) => {  const [message, setMessage] = useState('');

    } catch (error) {

      setMessage('❌ Lỗi: ' + error.message);    e.preventDefault();

    } finally {

      setLoading(false);        title: '',

    }

  };    if (!formData.title || !formData.author) {



  return (      setMessage('❌ Vui lòng nhập đầy đủ thông tin');  const handleChange = (e) => {

    <div style={{ maxWidth: '500px', margin: '50px auto', padding: '20px' }}>

      <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>      return;

        

        <h1 style={{ textAlign: 'center', color: '#333', marginBottom: '30px' }}>    }    setFormData({    author: '',  const [loading, setLoading] = useState(false);const AdminBookUpload = () => {

          📚 Thêm Sách Mới

        </h1>



        <form onSubmit={handleSubmit}>    setLoading(true);      ...formData,

          

          <div style={{ marginBottom: '15px' }}>    setMessage('⏳ Đang xử lý...');

            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>

              Tên sách *      [e.target.name]: e.target.value    description: ''

            </label>

            <input    try {

              type="text"

              value={title}      const response = await fetch('http://localhost/webdocsach/api/test-books.php', {    });

              onChange={(e) => setTitle(e.target.value)}

              placeholder="Nhập tên sách..."        method: 'POST',

              style={{

                width: '100%',        headers: {  };  });  const [bookData, setBookData] = useState({  const [loading, setLoading] = useState(false);

                padding: '10px',

                border: '1px solid #ddd',          'Content-Type': 'application/json',

                borderRadius: '5px',

                fontSize: '16px',        },

                boxSizing: 'border-box'

              }}        body: JSON.stringify(formData)

            />

          </div>      });  const handleSubmit = async (e) => {  const [message, setMessage] = useState('');



          <div style={{ marginBottom: '15px' }}>

            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>

              Tác giả *      const result = await response.json();    e.preventDefault();

            </label>

            <input      

              type="text"

              value={author}      if (result.success) {        title: '',  const [bookData, setBookData] = useState({

              onChange={(e) => setAuthor(e.target.value)}

              placeholder="Nhập tên tác giả..."        setMessage('✅ Thêm sách thành công!');

              style={{

                width: '100%',        setFormData({ title: '', author: '', description: '' });    if (!formData.title || !formData.author) {

                padding: '10px',

                border: '1px solid #ddd',      } else {

                borderRadius: '5px',

                fontSize: '16px',        setMessage('❌ Lỗi: ' + result.message);      setMessage('❌ Vui lòng nhập đầy đủ thông tin');  const handleInputChange = (e) => {

                boxSizing: 'border-box'

              }}      }

            />

          </div>    } catch (error) {      return;



          <div style={{ marginBottom: '20px' }}>      setMessage('❌ Lỗi: ' + error.message);

            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>

              Mô tả    } finally {    }    const { name, value } = e.target;    author: '',    title: '',

            </label>

            <textarea      setLoading(false);

              value={description}

              onChange={(e) => setDescription(e.target.value)}    }

              placeholder="Nhập mô tả sách..."

              rows="3"  };

              style={{

                width: '100%',    setLoading(true);    setBookData(prev => ({

                padding: '10px',

                border: '1px solid #ddd',  return (

                borderRadius: '5px',

                fontSize: '16px',    <div style={{ maxWidth: '600px', margin: '20px auto', padding: '20px' }}>    setMessage('⏳ Đang xử lý...');

                boxSizing: 'border-box',

                resize: 'vertical'      <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '30px', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>

              }}

            />              ...prev,    description: ''    author: '',

          </div>

        <h1 style={{ textAlign: 'center', color: '#1f2937', marginBottom: '30px' }}>

          {message && (

            <div style={{          📚 Thêm Sách Mới    try {

              padding: '10px',

              marginBottom: '15px',        </h1>

              borderRadius: '5px',

              backgroundColor: message.includes('✅') ? '#d4edda' : message.includes('⏳') ? '#fff3cd' : '#f8d7da',      const response = await fetch('http://localhost/webdocsach/api/test-books.php', {      [name]: value

              color: message.includes('✅') ? '#155724' : message.includes('⏳') ? '#856404' : '#721c24',

              textAlign: 'center'        <form onSubmit={handleSubmit}>

            }}>

              {message}                  method: 'POST',

            </div>

          )}          <div style={{ marginBottom: '20px' }}>



          <button            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>        headers: {    }));  });    description: '',

            type="submit"

            disabled={loading}              Tên sách *

            style={{

              width: '100%',            </label>          'Content-Type': 'application/json',

              padding: '12px',

              backgroundColor: loading ? '#6c757d' : '#007bff',            <input

              color: 'white',

              border: 'none',              type="text"        },  };

              borderRadius: '5px',

              fontSize: '16px',              name="title"

              fontWeight: 'bold',

              cursor: loading ? 'not-allowed' : 'pointer'              value={formData.title}        body: JSON.stringify(formData)

            }}

          >              onChange={handleChange}

            {loading ? 'Đang xử lý...' : '🚀 Thêm Sách'}

          </button>              placeholder="Nhập tên sách..."      });  const [message, setMessage] = useState('');    difficulty_level: 'beginner',

        </form>

              style={{

        <div style={{

          marginTop: '20px',                width: '100%',

          padding: '15px',

          backgroundColor: '#f8f9fa',                padding: '10px',

          borderRadius: '5px',

          fontSize: '14px',                border: '1px solid #ddd',      const result = await response.json();  const handleSubmit = async (e) => {

          color: '#6c757d'

        }}>                borderRadius: '5px',

          💡 Version đơn giản để test chức năng cơ bản

        </div>                fontSize: '16px',      



      </div>                boxSizing: 'border-box'

    </div>

  );              }}      if (result.success) {    e.preventDefault();    language: 'vi',

}

            />

export default AdminBookUpload;
          </div>        setMessage('✅ Thêm sách thành công!');



          <div style={{ marginBottom: '20px' }}>        setFormData({ title: '', author: '', description: '' });    

            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>

              Tác giả *      } else {

            </label>

            <input        setMessage('❌ Lỗi: ' + result.message);    if (!bookData.title || !bookData.author) {  const handleInputChange = (e) => {    publish_year: new Date().getFullYear(),

              type="text"

              name="author"      }

              value={formData.author}

              onChange={handleChange}    } catch (error) {      setMessage('❌ Vui lòng nhập tên sách và tác giả');

              placeholder="Nhập tên tác giả..."

              style={{      setMessage('❌ Lỗi: ' + error.message);

                width: '100%',

                padding: '10px',    } finally {      return;    const { name, value } = e.target;    publisher: '',

                border: '1px solid #ddd',

                borderRadius: '5px',      setLoading(false);

                fontSize: '16px',

                boxSizing: 'border-box'    }    }

              }}

            />  };

          </div>

    setBookData(prev => ({    file_type: 'pdf',

          <div style={{ marginBottom: '20px' }}>

            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>  return (

              Mô tả

            </label>    <div style={{ maxWidth: '600px', margin: '20px auto', padding: '20px' }}>    try {

            <textarea

              name="description"      <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '30px', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>

              value={formData.description}

              onChange={handleChange}              setLoading(true);      ...prev,    total_pages: '',

              placeholder="Nhập mô tả sách..."

              rows="4"        <h1 style={{ textAlign: 'center', color: '#1f2937', marginBottom: '30px' }}>

              style={{

                width: '100%',          📚 Thêm Sách Mới      setMessage('⏳ Đang xử lý...');

                padding: '10px',

                border: '1px solid #ddd',        </h1>

                borderRadius: '5px',

                fontSize: '16px',            [name]: value    category: '',

                boxSizing: 'border-box',

                resize: 'vertical'        <form onSubmit={handleSubmit}>

              }}

            />                // Test API connection first

          </div>

          <div style={{ marginBottom: '20px' }}>

          {message && (

            <div style={{            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>      const response = await fetch('http://localhost/webdocsach/api/test-books.php', {    }));    content: '' // Thêm field cho nội dung sách

              padding: '15px',

              marginBottom: '20px',              Tên sách *

              borderRadius: '5px',

              backgroundColor: message.includes('✅') ? '#d4edda' : message.includes('⏳') ? '#fff3cd' : '#f8d7da',            </label>        method: 'POST',

              border: `1px solid ${message.includes('✅') ? '#c3e6cb' : message.includes('⏳') ? '#ffeaa7' : '#f5c6cb'}`,

              color: message.includes('✅') ? '#155724' : message.includes('⏳') ? '#856404' : '#721c24'            <input

            }}>

              {message}              type="text"        headers: {  };  });

            </div>

          )}              name="title"



          <button              value={formData.title}          'Content-Type': 'application/json',

            type="submit"

            disabled={loading}              onChange={handleChange}

            style={{

              width: '100%',              placeholder="Nhập tên sách..."        },  const [coverFile, setCoverFile] = useState(null);

              padding: '15px',

              backgroundColor: loading ? '#6c757d' : '#007bff',              style={{

              color: 'white',

              border: 'none',                width: '100%',        body: JSON.stringify({

              borderRadius: '5px',

              fontSize: '16px',                padding: '10px',

              fontWeight: 'bold',

              cursor: loading ? 'not-allowed' : 'pointer'                border: '1px solid #ddd',          title: bookData.title,  const handleSubmit = async (e) => {  const [bookFile, setBookFile] = useState(null);

            }}

          >                borderRadius: '5px',

            {loading ? 'Đang xử lý...' : 'Thêm Sách'}

          </button>                fontSize: '16px',          author: bookData.author,

        </form>

                boxSizing: 'border-box'

        <div style={{

          marginTop: '20px',              }}          description: bookData.description    e.preventDefault();  const [uploadMethod, setUploadMethod] = useState('file'); // 'file' hoặc 'content'

          padding: '15px',

          backgroundColor: '#e9ecef',            />

          borderRadius: '5px',

          fontSize: '14px'          </div>        }),

        }}>

          💡 Đây là phiên bản test đơn giản. Chỉ lưu thông tin cơ bản.

        </div>

          <div style={{ marginBottom: '20px' }}>      });    

      </div>

    </div>            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>

  );

};              Tác giả *



export default AdminBookUpload;            </label>

            <input      if (!response.ok) {    if (!bookData.title || !bookData.author) {  const handleInputChange = (e) => {

              type="text"

              name="author"        throw new Error(`HTTP error! status: ${response.status}`);

              value={formData.author}

              onChange={handleChange}      }      setMessage('Vui lòng nhập tên sách và tác giả');    const { name, value } = e.target;

              placeholder="Nhập tên tác giả..."

              style={{

                width: '100%',

                padding: '10px',      const result = await response.json();      return;    setBookData(prev => ({

                border: '1px solid #ddd',

                borderRadius: '5px',      

                fontSize: '16px',

                boxSizing: 'border-box'      if (result.success) {    }      ...prev,

              }}

            />        setMessage('✅ Thêm sách thành công! ID: ' + result.data.book_id);

          </div>

        setBookData({      [name]: value

          <div style={{ marginBottom: '20px' }}>

            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>          title: '',

              Mô tả

            </label>          author: '',    try {    }));

            <textarea

              name="description"          description: ''

              value={formData.description}

              onChange={handleChange}        });      setLoading(true);  };

              placeholder="Nhập mô tả sách..."

              rows="4"      } else {

              style={{

                width: '100%',        setMessage('❌ Lỗi: ' + result.message);      setMessage('');

                padding: '10px',

                border: '1px solid #ddd',      }

                borderRadius: '5px',

                fontSize: '16px',              const uploadFile = async (file, fileType, relatedId = null) => {

                boxSizing: 'border-box',

                resize: 'vertical'    } catch (error) {

              }}

            />      console.error('Error:', error);      // Gửi data trực tiếp đến API admin-books-new.php    const formData = new FormData();

          </div>

      setMessage('❌ Lỗi kết nối: ' + error.message);

          {message && (

            <div style={{    } finally {      const response = await fetch('http://localhost/webdocsach/backend/api/admin/books-new.php', {    formData.append('file', file);

              padding: '15px',

              marginBottom: '20px',      setLoading(false);

              borderRadius: '5px',

              backgroundColor: message.includes('✅') ? '#d4edda' : message.includes('⏳') ? '#fff3cd' : '#f8d7da',    }        method: 'POST',    formData.append('user_id', '1'); // Admin user

              border: `1px solid ${message.includes('✅') ? '#c3e6cb' : message.includes('⏳') ? '#ffeaa7' : '#f5c6cb'}`,

              color: message.includes('✅') ? '#155724' : message.includes('⏳') ? '#856404' : '#721c24'  };

            }}>

              {message}        headers: {    formData.append('file_type', fileType);

            </div>

          )}  return (



          <button    <div style={{ maxWidth: '600px', margin: '20px auto', padding: '20px' }}>          'Content-Type': 'application/json',    if (relatedId) {

            type="submit"

            disabled={loading}      <div style={{ 

            style={{

              width: '100%',        backgroundColor: 'white',         },      formData.append('related_id', relatedId);

              padding: '15px',

              backgroundColor: loading ? '#6c757d' : '#007bff',        borderRadius: '8px', 

              color: 'white',

              border: 'none',        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',         body: JSON.stringify({      formData.append('related_type', 'book');

              borderRadius: '5px',

              fontSize: '16px',        padding: '30px' 

              fontWeight: 'bold',

              cursor: loading ? 'not-allowed' : 'pointer'      }}>          title: bookData.title,    }

            }}

          >        

            {loading ? 'Đang xử lý...' : 'Thêm Sách'}

          </button>        {/* Header */}          author: bookData.author,

        </form>

        <div style={{ textAlign: 'center', marginBottom: '30px' }}>

        <div style={{

          marginTop: '20px',          <h1 style={{           description: bookData.description,    const response = await fetch('http://localhost/webdocsach/api/file-upload.php', {

          padding: '15px',

          backgroundColor: '#e9ecef',            fontSize: '28px', 

          borderRadius: '5px',

          fontSize: '14px'            fontWeight: 'bold',           cover_image_url: '',      method: 'POST',

        }}>

          💡 Đây là phiên bản test đơn giản. Chỉ lưu thông tin cơ bản.            color: '#1f2937', 

        </div>

            margin: '0 0 10px 0'           file_url: ''      body: formData,

      </div>

    </div>          }}>

  );

};            📚 Thêm Sách Mới        }),    });



export default AdminBookUpload;          </h1>

          <p style={{ color: '#6b7280', margin: 0, fontSize: '16px' }}>      });

            Chức năng dành cho Admin

          </p>    const result = await response.json();

        </div>

      const result = await response.json();    if (!result.success) {

        {/* Form */}

        <form onSubmit={handleSubmit}>            throw new Error(result.message);

          

          {/* Tên sách */}      if (result.success) {    }

          <div style={{ marginBottom: '20px' }}>

            <label style={{         setMessage('✅ Thêm sách thành công!');    return result.data;

              display: 'block', 

              fontSize: '16px',         setBookData({  };

              fontWeight: '600', 

              color: '#374151',           title: '',

              marginBottom: '8px' 

            }}>          author: '',  const createBook = async (bookInfo) => {

              📖 Tên sách *

            </label>          description: ''    const response = await fetch('http://localhost/webdocsach/api/admin-books-new.php', {

            <input

              type="text"        });      method: 'POST',

              name="title"

              value={bookData.title}      } else {      headers: {

              onChange={handleInputChange}

              placeholder="Nhập tên sách..."        setMessage('❌ Lỗi: ' + result.message);        'Content-Type': 'application/json',

              required

              style={{      }      },

                width: '100%',

                padding: '12px 16px',            body: JSON.stringify(bookInfo),

                border: '2px solid #e5e7eb',

                borderRadius: '8px',    } catch (error) {    });

                fontSize: '16px',

                boxSizing: 'border-box',      console.error('Upload error:', error);

                transition: 'border-color 0.2s',

                outline: 'none'      setMessage('❌ Lỗi kết nối: ' + error.message);    const result = await response.json();

              }}

              onFocus={(e) => e.target.style.borderColor = '#3b82f6'}    } finally {    if (!result.success) {

              onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}

            />      setLoading(false);      throw new Error(result.message || 'Failed to create book');

          </div>

    }    }

          {/* Tác giả */}

          <div style={{ marginBottom: '20px' }}>  };    return result.data;

            <label style={{ 

              display: 'block',   };

              fontSize: '16px', 

              fontWeight: '600',   return (

              color: '#374151', 

              marginBottom: '8px'     <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>  const handleSubmit = async (e) => {

            }}>

              ✍️ Tác giả *      <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 2px 10px rgba(0,0,0,0.1)', padding: '20px' }}>    e.preventDefault();

            </label>

            <input            

              type="text"

              name="author"        {/* Header */}    if (!bookData.title || !bookData.author) {

              value={bookData.author}

              onChange={handleInputChange}        <div style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '16px', marginBottom: '24px' }}>      toast.error('Vui lòng nhập tên sách và tác giả');

              placeholder="Nhập tên tác giả..."

              required          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 8px 0' }}>      return;

              style={{

                width: '100%',            📚 Thêm Sách Mới (Admin)    }

                padding: '12px 16px',

                border: '2px solid #e5e7eb',          </h1>

                borderRadius: '8px',

                fontSize: '16px',          <p style={{ color: '#6b7280', margin: 0 }}>    if (uploadMethod === 'file' && !bookFile) {

                boxSizing: 'border-box',

                transition: 'border-color 0.2s',            Thêm sách mới vào thư viện một cách đơn giản      toast.error('Vui lòng chọn file sách');

                outline: 'none'

              }}          </p>      return;

              onFocus={(e) => e.target.style.borderColor = '#3b82f6'}

              onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}        </div>    }

            />

          </div>



          {/* Mô tả */}        {/* Form */}    if (uploadMethod === 'content' && !bookData.content.trim()) {

          <div style={{ marginBottom: '30px' }}>

            <label style={{         <form onSubmit={handleSubmit}>      toast.error('Vui lòng nhập nội dung sách');

              display: 'block', 

              fontSize: '16px',                 return;

              fontWeight: '600', 

              color: '#374151',           {/* Tên sách */}    }

              marginBottom: '8px' 

            }}>          <div style={{ marginBottom: '20px' }}>

              📝 Mô tả

            </label>            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>    try {

            <textarea

              name="description"              Tên sách *      setLoading(true);

              value={bookData.description}

              onChange={handleInputChange}            </label>      

              placeholder="Nhập mô tả ngắn về sách..."

              rows="4"            <input      // Step 1: Create book record

              style={{

                width: '100%',              type="text"      const bookInfo = {

                padding: '12px 16px',

                border: '2px solid #e5e7eb',              name="title"        ...bookData,

                borderRadius: '8px',

                fontSize: '16px',              value={bookData.title}        status: 'active'

                boxSizing: 'border-box',

                resize: 'vertical',              onChange={handleInputChange}      };

                transition: 'border-color 0.2s',

                outline: 'none',              placeholder="Nhập tên sách..."      

                fontFamily: 'inherit'

              }}              required      const bookResult = await createBook(bookInfo);

              onFocus={(e) => e.target.style.borderColor = '#3b82f6'}

              onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}              style={{      const bookId = bookResult.book_id;

            />

          </div>                width: '100%',      



          {/* Message Display */}                padding: '12px 16px',      // Step 2: Upload cover image if provided

          {message && (

            <div style={{                 border: '1px solid #d1d5db',      let coverUrl = null;

              marginBottom: '20px', 

              padding: '15px 20px',                 borderRadius: '6px',      if (coverFile) {

              borderRadius: '8px',

              backgroundColor: message.includes('✅') ? '#d1fae5' : message.includes('⏳') ? '#fef3c7' : '#fee2e2',                fontSize: '16px',        const coverResult = await uploadFile(coverFile, 'book_cover', bookId);

              color: message.includes('✅') ? '#065f46' : message.includes('⏳') ? '#92400e' : '#dc2626',

              border: `2px solid ${message.includes('✅') ? '#a7f3d0' : message.includes('⏳') ? '#fcd34d' : '#fecaca'}`,                boxSizing: 'border-box'        coverUrl = coverResult.file_path;

              fontSize: '16px',

              textAlign: 'center',              }}        

              fontWeight: '500'

            }}>            />        // Update book with cover URL

              {message}

            </div>          </div>        await fetch('http://localhost/webdocsach/backend/api/admin/books-new.php', {

          )}

          method: 'PUT',

          {/* Submit Button */}

          <button          {/* Tác giả */}          headers: {

            type="submit"

            disabled={loading}          <div style={{ marginBottom: '20px' }}>            'Content-Type': 'application/json',

            style={{

              width: '100%',            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>          },

              backgroundColor: loading ? '#9ca3af' : '#3b82f6',

              color: 'white',              Tác giả *          body: JSON.stringify({

              border: 'none',

              padding: '16px 20px',            </label>            id: bookId,

              borderRadius: '8px',

              fontSize: '18px',            <input            cover_image_url: coverUrl

              fontWeight: '600',

              cursor: loading ? 'not-allowed' : 'pointer',              type="text"          }),

              transition: 'all 0.2s',

              transform: loading ? 'scale(0.98)' : 'scale(1)'              name="author"        });

            }}

            onMouseOver={(e) => !loading && (e.target.style.backgroundColor = '#2563eb')}              value={bookData.author}      }

            onMouseOut={(e) => !loading && (e.target.style.backgroundColor = '#3b82f6')}

          >              onChange={handleInputChange}

            {loading ? '⏳ Đang thêm sách...' : '🚀 Thêm Sách Ngay'}

          </button>              placeholder="Nhập tên tác giả..."      // Step 3: Upload book file or save content

        </form>

              required      let fileUrl = null;

        {/* Info Box */}

        <div style={{               style={{      if (uploadMethod === 'file' && bookFile) {

          marginTop: '30px', 

          padding: '20px',                 width: '100%',        const fileType = bookData.file_type === 'pdf' ? 'book_pdf' : 'book_epub';

          backgroundColor: '#f8fafc', 

          borderRadius: '8px',                padding: '12px 16px',        const fileResult = await uploadFile(bookFile, fileType, bookId);

          borderLeft: '4px solid #3b82f6'

        }}>                border: '1px solid #d1d5db',        fileUrl = fileResult.file_path;

          <p style={{ 

            margin: 0,                 borderRadius: '6px',        

            color: '#475569', 

            fontSize: '14px',                 fontSize: '16px',        // Update book with file URL

            lineHeight: '1.6' 

          }}>                boxSizing: 'border-box'        await fetch('http://localhost/webdocsach/backend/api/admin/books-new.php', {

            💡 <strong>Thông tin:</strong> Đây là phiên bản đơn giản để test chức năng thêm sách. 

            Hệ thống sẽ lưu thông tin cơ bản vào database. Tính năng upload file và ảnh bìa               }}          method: 'PUT',

            sẽ được bổ sung trong phiên bản nâng cao.

          </p>            />          headers: {

        </div>

      </div>          </div>            'Content-Type': 'application/json',

    </div>

  );          },

};

          {/* Mô tả */}          body: JSON.stringify({

export default AdminBookUpload;
          <div style={{ marginBottom: '24px' }}>            id: bookId,

            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>            file_url: fileUrl

              Mô tả          }),

            </label>        });

            <textarea      } else if (uploadMethod === 'content') {

              name="description"        // Save content directly to database

              value={bookData.description}        await fetch('http://localhost/webdocsach/backend/api/admin/books-new.php', {

              onChange={handleInputChange}          method: 'PUT',

              placeholder="Nhập mô tả sách..."          headers: {

              rows="4"            'Content-Type': 'application/json',

              style={{          },

                width: '100%',          body: JSON.stringify({

                padding: '12px 16px',            id: bookId,

                border: '1px solid #d1d5db',            content: bookData.content,

                borderRadius: '6px',            file_type: 'text'

                fontSize: '16px',          }),

                boxSizing: 'border-box',        });

                resize: 'vertical'      }

              }}

            />      toast.success('Tải sách lên thành công!');

          </div>      

      // Reset form

          {/* Message */}      setBookData({

          {message && (        title: '',

            <div style={{         author: '',

              marginBottom: '20px',         description: '',

              padding: '12px 16px',         difficulty_level: 'beginner',

              borderRadius: '6px',        language: 'vi',

              backgroundColor: message.includes('✅') ? '#d1fae5' : '#fee2e2',        publish_year: new Date().getFullYear(),

              color: message.includes('✅') ? '#065f46' : '#dc2626',        publisher: '',

              border: `1px solid ${message.includes('✅') ? '#a7f3d0' : '#fecaca'}`        file_type: 'pdf',

            }}>        total_pages: '',

              {message}        category: '',

            </div>        content: ''

          )}      });

      setCoverFile(null);

          {/* Submit Button */}      setBookFile(null);

          <button      

            type="submit"      // Reset file inputs

            disabled={loading}      const coverInput = document.getElementById('coverInput');

            style={{      const bookInput = document.getElementById('bookInput');

              width: '100%',      if (coverInput) coverInput.value = '';

              backgroundColor: loading ? '#9ca3af' : '#3b82f6',      if (bookInput) bookInput.value = '';

              color: 'white',      

              border: 'none',    } catch (error) {

              padding: '14px 20px',      console.error('Upload error:', error);

              borderRadius: '6px',      toast.error('Tải lên thất bại: ' + error.message);

              fontSize: '16px',    } finally {

              fontWeight: '600',      setLoading(false);

              cursor: loading ? 'not-allowed' : 'pointer',    }

              transition: 'background-color 0.2s'  };

            }}

          >  return (

            {loading ? '⏳ Đang thêm sách...' : '📚 Thêm Sách'}    <div className="max-w-4xl mx-auto p-6">

          </button>      <div className="bg-white rounded-lg shadow-md">

        </form>        <div className="px-6 py-4 border-b border-gray-200">

          <h1 className="text-2xl font-bold text-gray-900">📚 Tải Sách Mới (Chỉ Admin)</h1>

        {/* Note */}          <p className="text-gray-600 mt-1">Thêm sách mới vào thư viện kèm ảnh bìa và file sách hoặc nội dung văn bản</p>

        <div style={{         </div>

          marginTop: '24px', 

          padding: '16px',         <form onSubmit={handleSubmit} className="p-6 space-y-6">

          backgroundColor: '#f3f4f6',           {/* Basic Book Info */}

          borderRadius: '6px',          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          borderLeft: '4px solid #3b82f6'            <div>

        }}>              <label className="block text-sm font-medium text-gray-700 mb-2">

          <p style={{ margin: 0, color: '#374151', fontSize: '14px' }}>                Tên sách *

            💡 <strong>Lưu ý:</strong> Phiên bản đơn giản này chỉ thêm thông tin cơ bản của sách.               </label>

            Các tính năng upload file và ảnh bìa sẽ được bổ sung sau.              <input

          </p>                type="text"

        </div>                name="title"

      </div>                value={bookData.title}

    </div>                onChange={handleInputChange}

  );                required

};                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"

                placeholder="Nhập tên sách"

export default AdminBookUpload;              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tác giả *
              </label>
              <input
                type="text"
                name="author"
                value={bookData.author}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Nhập tên tác giả"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mô tả sách
            </label>
            <textarea
              name="description"
              value={bookData.description}
              onChange={handleInputChange}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Nhập mô tả về nội dung sách"
            />
          </div>

          {/* Book Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Độ khó
              </label>
              <select
                name="difficulty_level"
                value={bookData.difficulty_level}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="beginner">Cơ bản</option>
                <option value="intermediate">Trung bình</option>
                <option value="advanced">Nâng cao</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ngôn ngữ
              </label>
              <select
                name="language"
                value={bookData.language}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="vi">Tiếng Việt</option>
                <option value="en">Tiếng Anh</option>
                <option value="fr">Tiếng Pháp</option>
                <option value="es">Tiếng Tây Ban Nha</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Thể loại
              </label>
              <input
                type="text"
                name="category"
                value={bookData.category}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Ví dụ: Tiểu thuyết, Khoa học, Lịch sử..."
              />
            </div>
          </div>

          {/* Publishing Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Năm xuất bản
              </label>
              <input
                type="number"
                name="publish_year"
                value={bookData.publish_year}
                onChange={handleInputChange}
                min="1900"
                max="2030"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nhà xuất bản
              </label>
              <input
                type="text"
                name="publisher"
                value={bookData.publisher}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Nhập tên nhà xuất bản"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tổng số trang
              </label>
              <input
                type="number"
                name="total_pages"
                value={bookData.total_pages}
                onChange={handleInputChange}
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Số trang của sách"
              />
            </div>
          </div>

          {/* Upload Method Selection */}
          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">📝 Phương thức thêm nội dung</h3>
            <div className="flex gap-4 mb-6">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="uploadMethod"
                  value="file"
                  checked={uploadMethod === 'file'}
                  onChange={(e) => setUploadMethod(e.target.value)}
                  className="mr-2"
                />
                <span>Tải file lên (PDF/EPUB)</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="uploadMethod"
                  value="content"
                  checked={uploadMethod === 'content'}
                  onChange={(e) => setUploadMethod(e.target.value)}
                  className="mr-2"
                />
                <span>Dán nội dung văn bản</span>
              </label>
            </div>
          </div>

          {/* Content based on upload method */}
          {uploadMethod === 'content' ? (
            /* Text Content Input */
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                📝 Nội dung sách *
              </label>
              <textarea
                name="content"
                value={bookData.content}
                onChange={handleInputChange}
                rows={20}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                placeholder="Dán nội dung sách vào đây..."
                required={uploadMethod === 'content'}
              />
              <p className="mt-1 text-sm text-gray-500">
                Bạn có thể dán toàn bộ nội dung sách vào đây. Hệ thống sẽ tự động chia thành các trang.
              </p>
            </div>
          ) : (
            /* File Upload Section */
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">📎 Tải file lên</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Loại file
                  </label>
                  <select
                    name="file_type"
                    value={bookData.file_type}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="pdf">PDF</option>
                    <option value="epub">EPUB</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    📖 File sách ({bookData.file_type.toUpperCase()}) *
                  </label>
                  <input
                    id="bookInput"
                    type="file"
                    accept={bookData.file_type === 'pdf' ? '.pdf' : '.epub'}
                    onChange={(e) => setBookFile(e.target.files[0])}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    required={uploadMethod === 'file'}
                  />
                  {bookFile && (
                    <p className="mt-1 text-sm text-green-600">
                      ✅ Đã chọn: {bookFile.name}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Cover Image Upload */}
          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">📷 Ảnh bìa sách</h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                📷 Ảnh bìa sách (JPG, PNG, WebP)
              </label>
              <input
                id="coverInput"
                type="file"
                accept="image/*"
                onChange={(e) => setCoverFile(e.target.files[0])}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
              {coverFile && (
                <p className="mt-1 text-sm text-green-600">
                  ✅ Đã chọn: {coverFile.name}
                </p>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div className="border-t border-gray-200 pt-6">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Đang tải sách lên...
                </div>
              ) : (
                '📚 Tải sách lên'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminBookUpload;
