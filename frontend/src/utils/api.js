/**
 * Utility function for making API calls with proper error handling
 */

export const apiCall = async (url, options = {}) => {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Origin': 'http://localhost:5177',
        ...options.headers
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      console.error('AI Bulee Error: Expected JSON but received:', text);
      throw new Error('Response is not JSON');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('AI Bulee Error:', error);
    throw error;
  }
};

/**
 * Utility function for making API calls with automatic retry
 */
export const apiCallWithRetry = async (url, options = {}, retries = 2) => {
  for (let i = 0; i <= retries; i++) {
    try {
      return await apiCall(url, options);
    } catch (error) {
      if (i === retries) {
        throw error;
      }
      // Wait before retry
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
};

/**
 * Wrapper for common GET requests
 */
export const apiGet = (url, options = {}) => {
  return apiCall(url, {
    ...options,
    method: 'GET'
  });
};

/**
 * Wrapper for common POST requests
 */
export const apiPost = (url, data, options = {}) => {
  return apiCall(url, {
    ...options,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    body: JSON.stringify(data)
  });
};

/**
 * Wrapper for form data POST requests
 */
export const apiPostFormData = (url, formData, options = {}) => {
  return apiCall(url, {
    ...options,
    method: 'POST',
    body: formData
  });
};