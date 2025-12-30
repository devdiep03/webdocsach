/**
 * Format raw chapter content to match dashboard display format
 * Converts plain text into structured paragraphs and numbered lists
 */

export const formatChapterContent = (rawContent) => {
  if (!rawContent || typeof rawContent !== 'string') {
    return rawContent;
  }

  console.log('🎨 Formatting content:', rawContent.substring(0, 200));

  // Check for numbered patterns (1., 2., etc.)
  const hasNumberedPattern = /\d+\.\s+[^.]+/g.test(rawContent);
  
  // Check for implied list pattern (lines that look like list items)
  const hasImpliedList = /^[A-ZÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴĐ]/gm.test(rawContent) && 
                         rawContent.split('\n').filter(line => line.trim().length > 0).length > 3;

  if (hasNumberedPattern) {
    return formatNumberedContent(rawContent);
  } else if (hasImpliedList) {
    return formatImpliedListContent(rawContent);
  } else {
    return formatPlainContent(rawContent);
  }
};

// Format content that already has numbers (1., 2., etc.)
const formatNumberedContent = (rawContent) => {
  let processedContent = rawContent
    .replace(/(\d+\.\s+)/g, '\n$1')
    .replace(/\n+/g, '\n')
    .trim();
  
  const lines = processedContent
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);

  let formattedContent = '';
  let currentParagraph = '';
  let inNumberedList = false;
  let listItems = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const numberedListMatch = line.match(/^(\d+)\.\s*(.+)/);
    
    if (numberedListMatch) {
      if (currentParagraph.trim()) {
        formattedContent += `<p class="chapter-paragraph">${currentParagraph.trim()}</p>\n`;
        currentParagraph = '';
      }
      
      if (!inNumberedList) {
        if (listItems.length > 0) {
          formattedContent += '<ol class="chapter-numbered-list">\n';
          listItems.forEach(item => {
            formattedContent += `  <li class="chapter-list-item">${item}</li>\n`;
          });
          formattedContent += '</ol>\n';
          listItems = [];
        }
        inNumberedList = true;
      }
      
      listItems.push(numberedListMatch[2]);
    } else {
      if (inNumberedList && listItems.length > 0) {
        formattedContent += '<ol class="chapter-numbered-list">\n';
        listItems.forEach(item => {
          formattedContent += `  <li class="chapter-list-item">${item}</li>\n`;
        });
        formattedContent += '</ol>\n';
        listItems = [];
        inNumberedList = false;
      }
      
      if (currentParagraph) {
        currentParagraph += ' ' + line;
      } else {
        currentParagraph = line;
      }
      
      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.match(/^\d+\.\s/)) {
        if (currentParagraph.trim()) {
          formattedContent += `<p class="chapter-paragraph">${currentParagraph.trim()}</p>\n`;
          currentParagraph = '';
        }
      }
    }
  }
  
  if (inNumberedList && listItems.length > 0) {
    formattedContent += '<ol class="chapter-numbered-list">\n';
    listItems.forEach(item => {
      formattedContent += `  <li class="chapter-list-item">${item}</li>\n`;
    });
    formattedContent += '</ol>\n';
  }
  
  if (currentParagraph.trim()) {
    formattedContent += `<p class="chapter-paragraph">${currentParagraph.trim()}</p>\n`;
  }

  return formattedContent;
};

// Format content that has implied list structure (lines starting with capital letters)
const formatImpliedListContent = (rawContent) => {
  const lines = rawContent
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);

  let formattedContent = '';
  let currentParagraph = '';
  let listItems = [];
  let inIntroduction = true;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Check if this line looks like a list item (starts with capital letter and is not too long)
    const looksLikeListItem = /^[A-ZÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴĐ]/.test(line) 
                             && line.length < 150 
                             && !line.includes('Carnegie')
                             && !line.includes('chương');
    
    if (looksLikeListItem && !inIntroduction) {
      // This is a list item
      listItems.push(line);
    } else {
      // This is a paragraph
      if (listItems.length > 0) {
        // We have accumulated list items, output them first
        formattedContent += '<ol class="chapter-numbered-list">\n';
        listItems.forEach(item => {
          formattedContent += `  <li class="chapter-list-item">${item}</li>\n`;
        });
        formattedContent += '</ol>\n';
        listItems = [];
        inIntroduction = false;
      }
      
      // Add to current paragraph
      if (currentParagraph) {
        currentParagraph += ' ' + line;
      } else {
        currentParagraph = line;
      }
      
      // Check if this seems to be the end of a paragraph
      const nextLine = lines[i + 1];
      const nextLooksLikeListItem = nextLine && /^[A-ZÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴĐ]/.test(nextLine) 
                                    && nextLine.length < 150;
      
      if (!nextLine || nextLooksLikeListItem || currentParagraph.length > 200) {
        if (currentParagraph.trim()) {
          formattedContent += `<p class="chapter-paragraph">${currentParagraph.trim()}</p>\n`;
          currentParagraph = '';
          inIntroduction = false;
        }
      }
    }
  }
  
  // Handle remaining content
  if (listItems.length > 0) {
    formattedContent += '<ol class="chapter-numbered-list">\n';
    listItems.forEach(item => {
      formattedContent += `  <li class="chapter-list-item">${item}</li>\n`;
    });
    formattedContent += '</ol>\n';
  }
  
  if (currentParagraph.trim()) {
    formattedContent += `<p class="chapter-paragraph">${currentParagraph.trim()}</p>\n`;
  }

  console.log('🎨 Formatted implied list content:', formattedContent);
  return formattedContent;
};

// Format plain content without special structure
const formatPlainContent = (rawContent) => {
  // Database uses single newlines (\n) not double newlines (\n\n)
  // We need to preserve these line breaks exactly like Dashboard does
  
  // Simply return raw content with proper styling - let CSS handle line breaks
  // This matches exactly how Dashboard displays content with whiteSpace: 'pre-wrap'
  return `<div style="white-space: pre-wrap; word-break: break-word; line-height: 1.8;">${rawContent}</div>`;
};

/**
 * Format content for better readability - alternative approach
 */
export const formatReadableContent = (content) => {
  if (!content) return content;
  
  // Convert to formatted HTML with proper structure
  let formatted = content
    // Convert numbered lists
    .replace(/(\d+)\.\s*([^\n]+)/g, '<li class="formatted-list-item">$2</li>')
    // Group consecutive list items
    .replace(/(<li class="formatted-list-item">.*?<\/li>)\s*(?=<li class="formatted-list-item">)/gs, '$1\n')
    // Wrap list items in ol
    .replace(/(<li class="formatted-list-item">.*?<\/li>)+/gs, '<ol class="formatted-numbered-list">$&</ol>')
    // Convert paragraphs (lines not in lists)
    .replace(/(?<!<\/li>)\n([^<\n][^\n]*)/g, '\n<p class="formatted-paragraph">$1</p>')
    // Clean up extra newlines
    .replace(/\n\s*\n/g, '\n')
    .trim();

  return formatted;
};