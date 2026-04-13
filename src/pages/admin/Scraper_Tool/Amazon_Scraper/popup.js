function scraperFunc(selectedFields) {
  const data = {};

  if (selectedFields.includes("productName")) {
    const titleEl = document.querySelector("#productTitle") || document.querySelector("#title") || document.querySelector("h1");
    data.productName = titleEl ? titleEl.innerText.trim() : "Not found";
  }

  if (selectedFields.includes("price")) {
    const offscreen = document.querySelector(".a-price .a-offscreen");
    if (offscreen && offscreen.textContent.trim()) {
      data.price = offscreen.textContent.trim();
    } else {
      const whole = document.querySelector(".a-price-whole");
      const fraction = document.querySelector(".a-price-fraction");
      const symbol = document.querySelector(".a-price-symbol");
      if (whole && whole.textContent.trim()) {
        const symbolText = symbol ? symbol.textContent.trim() : "";
        const wholeText = whole.textContent.trim();
        const fractionText = fraction ? fraction.textContent.trim() : "";
        data.price = symbolText + wholeText + fractionText;
      } else {
        const fallback = document.querySelector(".a-color-price");
        data.price = fallback && fallback.textContent.trim() ? fallback.textContent.trim() : "Not found";
      }
    }
  }

  if (selectedFields.includes("rating")) {
    const popoverText = document.querySelector(".a-popover-trigger .a-size-small.a-color-base");
    const iconAlt = document.querySelector("i[class*='a-icon-star'] .a-icon-alt");
    if (popoverText && popoverText.innerText.trim()) {
      data.rating = popoverText.innerText.trim();
    } else if (iconAlt && iconAlt.textContent.trim()) {
      data.rating = iconAlt.textContent.trim();
    } else {
      data.rating = "Not found";
    }
  }

  if (selectedFields.includes("description")) {
    let descLines = [];
    const bulletItems = document.querySelectorAll("#feature-bullets li span.a-list-item, .product-facts-title ~ ul li span.a-list-item, h3.product-facts-title + ul li span.a-list-item");
    
    if (bulletItems.length > 0) {
      descLines = [...bulletItems].map(li => "- " + li.textContent.trim()).filter(t => t !== "- ");
    } else {
      const headings = document.querySelectorAll("h1, h2, h3, h4, .product-facts-title");
      for (const h of headings) {
        const text = h.textContent.trim().toLowerCase();
        if (text === "about this item" || text === "product description") {
          const container = h.closest("div") || h.parentElement;
          if (container) {
            const items = container.querySelectorAll("li span.a-list-item");
            if (items.length > 0) {
              descLines = [...items].map(li => "- " + li.textContent.trim()).filter(t => t !== "- ");
              break;
            }
            const pTags = container.querySelectorAll("p");
            if (pTags.length > 0) {
              descLines = [...pTags].map(p => p.textContent.trim()).filter(t => t.length > 0);
              break;
            }
          }
        }
      }
    }
    data.description = descLines.length > 0 ? descLines.join("\n") : "Not found";
  }

  if (selectedFields.includes("category")) {
    const breadcrumbList = document.querySelector("#wayfinding-breadcrumbs_container ul, ul.a-unordered-list.a-horizontal.a-size-small");
    if (breadcrumbList) {
      const links = breadcrumbList.querySelectorAll("a.a-link-normal");
      const categories = [...links].map(a => a.textContent.trim()).filter(t => t.length > 0);
      data.category = categories.length > 0 ? categories.join(", ") : "Not found";
    } else {
      data.category = "Not found";
    }
  }

  if (selectedFields.includes("comments")) {
    const comments = document.querySelectorAll('div[data-hook="review"], div[id^="customer_review-"]');
    const commentResults = [];

    comments.forEach((comment, i) => {
      // Username
      const usernameEl = comment.querySelector(".a-profile-name");
      const username = usernameEl ? usernameEl.textContent.trim() : "Unknown";

      // Stars
      const starEl = comment.querySelector('i[data-hook="review-star-rating"] .a-icon-alt, i[class*="a-star-"] .a-icon-alt');
      let stars = 0;
      if (starEl) {
        const starMatch = starEl.textContent.match(/^(\d(\.\d)?)/);
        if (starMatch) stars = parseFloat(starMatch[1]);
      }

      // Date
      const dateEl = comment.querySelector('[data-hook="review-date"]');
      let dateText = "No date";
      if (dateEl) {
        const fullText = dateEl.textContent.trim();
        const dateMatch = fullText.match(/on (.*)$/i);
        if (dateMatch) {
          const rawDate = dateMatch[1].trim();
          const d = new Date(rawDate);
          if (!isNaN(d.getTime())) {
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, "0");
            const day = String(d.getDate()).padStart(2, "0");
            dateText = `${year}-${month}-${day}`;
          } else {
            dateText = rawDate;
          }
        } else {
          dateText = fullText;
        }
      }

      // Review Text
      const reviewEl = comment.querySelector('.review-text-content.a-expander-partial-collapse-content span, .a-expander-content-expanded span, [data-hook="review-collapsed"] span, .review-text-content span, [data-hook="review-body"] span');
      let reviewText = "No review text";
      if (reviewEl) {
        reviewText = reviewEl.innerText.trim();
      } else {
        const fallbackEl = comment.querySelector(".review-text-content");
        if (fallbackEl) reviewText = fallbackEl.innerText.trim();
      }

      commentResults.push({ index: i + 1, username, stars, date: dateText, review: reviewText });
    });
    
    data.comments = commentResults;
  }

  // Images
  if (selectedFields.includes("image1") || selectedFields.includes("image2") || selectedFields.includes("image3")) {
    const urls = [];
    const thumbnails = document.querySelectorAll("li.imageThumbnail img, .a-button-thumbnail img, #altImages img");
    
    for (const el of thumbnails) {
      let url = el.src;
      if (url && !url.includes("data:image")) {
        url = url.replace(/\._[^.]+\./, "."); // Strip Amazon sizing parameter to get full-res image
        if (!urls.includes(url)) {
          urls.push(url);
        }
      }
    }

    if (selectedFields.includes("image1")) data.image1 = urls.length > 0 ? urls[0] : "Not found";
    if (selectedFields.includes("image2")) data.image2 = urls.length > 1 ? urls[1] : "Not found";
    if (selectedFields.includes("image3")) data.image3 = urls.length > 2 ? urls[2] : "Not found";
  }

  // Shop Image
  if (selectedFields.includes("shopImage")) {
    const shopImgEl = document.querySelector('a[data-testid="header-logo"] img, #storefront-link img, img[alt*="home page" i]');
    data.shopImage = shopImgEl ? shopImgEl.src : "Not found";
  }

  // Shop Name
  if (selectedFields.includes("shopName")) {
    const shopNameEl = document.querySelector('li[data-testid="breadcrumb-item"] a span, #bylineInfo');
    data.shopName = shopNameEl ? shopNameEl.textContent.trim() : "Not found";
  }

  // Shop Link (Always Scrape)
  const shopLinkEl = document.querySelector('a[data-testid="header-logo"], #bylineInfo, #storefront-link');
  let extractedShopLink = shopLinkEl ? (shopLinkEl.href || shopLinkEl.getAttribute("href")) : "Not found";
  if (extractedShopLink && extractedShopLink.startsWith("/")) {
    extractedShopLink = "https://www.amazon.com" + extractedShopLink;
  }
  data.shopLink = extractedShopLink;

  // Product Link (Always Scrape)
  data.productLink = window.location.href.split('?')[0]; 
  return data;
}

// Checkbox ID to field key mapping
const fieldMap = {
  chk_productName: "productName",
  chk_price: "price",
  chk_rating: "rating",
  chk_description: "description",
  chk_category: "category",
  chk_shopImage: "shopImage",
  chk_shopName: "shopName",
  chk_image1: "image1",
  chk_image2: "image2",
  chk_image3: "image3",
  chk_comments: "comments",
};

// Labels for display
const labelMap = {
  productName: "Product Name",
  price: "Price",
  rating: "Star Rating",
  description: "Product Description",
  category: "Category",
  shopImage: "Shop Image",
  shopName: "Shop Name",
  image1: "Image 1",
  image2: "Image 2",
  image3: "Image 3",
  comments: "Product Comments",
};

// Global variable to hold scraped structured data for export
let lastScrapedData = null;
let autoScrapeInterval = null;

// Helper to merge and deduplicate
function mergeScrapedData(newData) {
  if (!lastScrapedData) {
    lastScrapedData = newData;
    return true; // Data changed
  }
  
  let changed = false;

  // Merge simple fields
  for (const key of Object.keys(newData)) {
    if (key !== "comments" && newData[key] && newData[key] !== "Not found") {
      if (lastScrapedData[key] !== newData[key]) {
        lastScrapedData[key] = newData[key];
        changed = true;
      }
    }
  }

  // Deduplicate comments
  if (newData.comments && newData.comments.length > 0) {
    if (!lastScrapedData.comments) lastScrapedData.comments = [];
    
    // Create a Set of existing "unique signatures"
    const existingSignatures = new Set(
      lastScrapedData.comments.map(c => `${c.username}|${c.date}|${c.review}`)
    );

    for (const newC of newData.comments) {
      const sig = `${newC.username}|${newC.date}|${newC.review}`;
      if (!existingSignatures.has(sig)) {
        lastScrapedData.comments.push(newC); // Add new comment
        existingSignatures.add(sig); // Remember it
        changed = true;
      }
    }
  }

  return changed;
}

// Re-render UI from global state
function renderUI(selectedFields) {
  const resultsEl = document.getElementById("results");
  if (!lastScrapedData) {
    resultsEl.value = "";
    document.getElementById("dataCount").innerText = "";
    document.getElementById("exportActionBtns").style.display = "none";
    return;
  }

  let output = "";
  let count = 0;

  for (const field of selectedFields) {
    if (field === "comments") {
      const comments = lastScrapedData.comments || [];
      if (comments.length === 0) {
        output += "\n--- Product Comments ---\nNo comments found. Scroll down to load comments first.\n";
      } else {
        output += `\n--- Product Comments (${comments.length}) ---\n`;
        comments.forEach((c, idx) => {
          // Re-index so it's clean regardless of when it was scraped
          c.index = idx + 1;
          output += `\n#${c.index} | ${c.username} | ${c.stars} | ${c.date}\n${c.review}\n`;
        });
        count += comments.length;
      }
    } else {
      const value = lastScrapedData[field];
      if (value && value !== "Not found" && value !== "No category found on this page.") count++;
      output += `${labelMap[field]}: ${value || "Not found"}\n`;
    }
  }

  resultsEl.value = output.trim();
  document.getElementById("dataCount").innerText = `Total Unique Data Retrieved: ${count}`;
  if (count > 0) document.getElementById("exportActionBtns").style.display = "flex";
}

function runScrapeTool(isAuto = false) {
  const selectedFields = [];
  for (const [checkboxId, fieldKey] of Object.entries(fieldMap)) {
    const checkbox = document.getElementById(checkboxId);
    if (checkbox && checkbox.checked) selectedFields.push(fieldKey);
  }

  const resultsEl = document.getElementById("results");
  if (selectedFields.length === 0) {
    if (!isAuto) resultsEl.value = "⚠️ No fields selected!";
    return;
  }

  if (!isAuto) resultsEl.value = "⏳ Scraping...";

  chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
    if (!tabs[0]) {
      if (!isAuto) resultsEl.value = "❌ No active tab found.";
      return;
    }

    chrome.scripting.executeScript(
      { target: { tabId: tabs[0].id }, func: scraperFunc, args: [selectedFields] },
      (results) => {
        if (!results || !results[0] || !results[0].result) {
          if (!isAuto) resultsEl.value = "❌ Failed to scrape. Make sure you're on a Shopee product page.";
          return;
        }

        const data = results[0].result;
        const changed = mergeScrapedData(data); // Deduplicate

        if (changed || !isAuto) {
          renderUI(selectedFields); // Only re-render if something changed, or if it was a manual click
        }
      }
    );
  });
}

// Scrape button (Manual execution)
document.getElementById("scrapeBtn").addEventListener("click", () => runScrapeTool(false));

// Clear button
document.getElementById("clearBtn").addEventListener("click", () => {
  lastScrapedData = null;
  renderUI([]);
  document.getElementById("results").value = "🧹 Data cleared!";
});

// Auto-Scrape toggle
document.getElementById("chk_autoScrape").addEventListener("change", (e) => {
  if (e.target.checked) {
    // Run immediately, then repeat every 5 seconds
    runScrapeTool(true);
    autoScrapeInterval = setInterval(() => runScrapeTool(true), 5000);
    document.getElementById("results").value += "\n\n⚡ Auto-Scraping activated: Try shifting to a new page or clicking 'Next' on comments...";
  } else {
    clearInterval(autoScrapeInterval);
    autoScrapeInterval = null;
    document.getElementById("results").value += "\n\n🛑 Auto-Scraping stopped.";
  }
});

// Generate CSV Blob
function generateCsvBlob() {
  if (!lastScrapedData) return null;

  const data = lastScrapedData;
  const comments = data.comments && data.comments.length > 0 ? data.comments : [{}]; // default 1 row if no comments

  // Headers
  const baseHeaders = ["Platform", "Product Name", "Product Link", "Price", "Star Rating", "Product Description", "Category", "Shop Name", "Shop Link", "Shop Image", "Image 1", "Image 2", "Image 3"];
  const commentHeaders = ["Username", "Stars", "Date", "Reviews", "Total Reviews"];
  const allHeaders = [...baseHeaders, ...commentHeaders];

  let csvRows = [];
  csvRows.push(allHeaders.map(h => `"${h}"`).join(","));

  // Helper to escape quotes and handle newlines in CSV
  const escapeCsv = (str) => {
    if (!str) return '""';
    return `"${String(str).replace(/"/g, '""')}"`;
  };

  const getBaseValue = (key) => escapeCsv(data[key] && data[key] !== "Not found" ? data[key] : "");

  comments.forEach((c, index) => {
    const row = [
      escapeCsv("Amazon"), // Platform
      getBaseValue("productName"),
      getBaseValue("productLink"),
      getBaseValue("price"),
      getBaseValue("rating"),
      getBaseValue("description"),
      getBaseValue("category"),
      getBaseValue("shopName"),
      getBaseValue("shopLink"),
      getBaseValue("shopImage"),
      getBaseValue("image1"),
      getBaseValue("image2"),
      getBaseValue("image3"),
      escapeCsv(c.username || ""),
      escapeCsv(c.stars !== undefined ? c.stars : ""),
      escapeCsv(c.date || ""),
      escapeCsv(c.review || ""),
      index === 0 ? escapeCsv(comments.length) : '""'
    ];
    csvRows.push(row.join(","));
  });

  const csvContent = csvRows.join("\n");
  return new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
}

// Export CSV
document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const blob = generateCsvBlob();
  if (!blob) return;
  
  // Create download link
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", `amazon_product_${new Date().getTime()}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
});

// Save to Firebase using REST API to prevent module loading errors
document.getElementById("saveFirebaseBtn").addEventListener("click", async () => {
  const blob = generateCsvBlob();
  if (!blob) return;

  const saveBtn = document.getElementById("saveFirebaseBtn");
  const resultsEl = document.getElementById("results");
  const originalText = resultsEl.value;

  const PROJECT_ID = "recipeapp-81cab";
  const BUCKET = "recipeapp-81cab.appspot.com";
  const API_KEY = "AIzaSyBL8xFH4nJ-jOvgtxQux7VuaIyMGMVptVI";

  saveBtn.disabled = true;
  saveBtn.innerHTML = '<span class="btn-icon">⏳</span> Uploading...';
  resultsEl.value = "☁ Uploading CSV to Firebase Storage...\n\n" + originalText;

  try {
    const filename = `product_files/amazon_product_${new Date().getTime()}.csv`;
    
    // 1. Upload to Firebase Storage using REST API
    const storageUrl = `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o?name=${encodeURIComponent(filename)}&key=${API_KEY}`;
    
    const storageRes = await fetch(storageUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/csv"
      },
      body: blob
    });
    
    if (!storageRes.ok) throw new Error("Storage upload failed: " + await storageRes.text());
    
    const storageData = await storageRes.json();
    
    // Construct public download URL from response token
    const downloadURL = `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(filename)}?alt=media&token=${storageData.downloadTokens}`;
    
    // 2. Save data to Firestore using REST API
    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/products?key=${API_KEY}`;
    
    const firestoreDoc = {
      fields: {
        fileType: { stringValue: "text/csv" },
        fileURL: { stringValue: downloadURL },
        updatedAt: { timestampValue: new Date().toISOString() },
        platform: { stringValue: "Amazon" }
      }
    };

    const fsRes = await fetch(firestoreUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(firestoreDoc)
    });

    if (!fsRes.ok) throw new Error("Firestore save failed: " + await fsRes.text());

    saveBtn.innerHTML = '<span class="btn-icon">✅</span> Saved!';
    resultsEl.value = "✅ Successfully saved to Firebase!\n\n" + originalText;

    // Reset button after 3 seconds
    setTimeout(() => {
      saveBtn.disabled = false;
      saveBtn.innerHTML = '<span class="btn-icon">☁</span> Save to DB';
    }, 3000);
  } catch (error) {
    console.error("Firebase REST Error:", error);
    saveBtn.disabled = false;
    saveBtn.innerHTML = '<span class="btn-icon">❌</span> Error';
    resultsEl.value = "❌ Error saving to Firebase: " + error.message + "\n\n" + originalText;

    setTimeout(() => {
      saveBtn.innerHTML = '<span class="btn-icon">☁</span> Save to DB';
    }, 3000);
  }
});

// === SENTIVIEW AUTH LOGIC ===
document.addEventListener('DOMContentLoaded', () => {
  const authView = document.getElementById('authView');
  const scraperView = document.getElementById('scraperView');
  const svApiKeyInput = document.getElementById('svApiKeyInput');
  const svConnectBtn = document.getElementById('svConnectBtn');
  const svStatusDot = document.getElementById('svStatusDot');
  const svStatusText = document.getElementById('svStatusText');
  const svStatusPill = document.getElementById('svStatusPill');
  const svLogoutBtn = document.getElementById('svLogoutBtn');

  // Check if API key exists in storage
  chrome.storage.local.get(['svApiKey_amazon'], (result) => {
    if (result.svApiKey_amazon && result.svApiKey_amazon.startsWith('sv_amazon_')) {
      showScraperView();
    } else {
      showAuthView();
    }
  });

  svConnectBtn.addEventListener('click', async () => {
    const key = svApiKeyInput.value.trim();
    if (key.startsWith('sv_amazon_')) {
      svConnectBtn.innerText = 'Connecting...';
      svConnectBtn.disabled = true;
      
      try {
        const PROJECT_ID = "recipeapp-81cab"; 
        const FB_API_KEY = "AIzaSyBL8xFH4nJ-jOvgtxQux7VuaIyMGMVptVI"; 
        
        const response = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/api_keys/${key}?updateMask.fieldPaths=isConnected&key=${FB_API_KEY}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: { isConnected: { booleanValue: true } } })
        });
        
        if (response.ok) {
          chrome.storage.local.set({ svApiKey_amazon: key }, () => {
            showScraperView();
            svConnectBtn.innerText = 'Connect to Sentiview';
            svConnectBtn.disabled = false;
            svStatusDot.classList.add('connected');
            svStatusPill.classList.add('connected');
            svStatusText.innerText = 'Connected';
          });
        } else {
          const errData = await response.json();
          console.error("Firebase Error:", errData);
          if (errData.error && errData.error.status === "NOT_FOUND") {
            alert('Failed! The API key does not exist. Ensure you generated it from the Admin Panel first.');
          } else if (errData.error && errData.error.status === "PERMISSION_DENIED") {
            alert('Connected locally! but Firestore rules blocked the status update on the web app.');
            chrome.storage.local.set({ svApiKey_amazon: key }, () => showScraperView());
          } else {
            alert(`Connection Failed: ${errData.error?.message || 'Unknown error'}`);
          }
          svConnectBtn.innerText = 'Connect to Sentiview';
          svConnectBtn.disabled = false;
        }
      } catch (err) {
        alert('Network error while connecting.');
        svConnectBtn.innerText = 'Connect to Sentiview';
        svConnectBtn.disabled = false;
      }
    } else {
      alert('Invalid API key format for Amazon. It must start with "sv_amazon_"');
    }
  });

  if (svLogoutBtn) {
    svLogoutBtn.addEventListener('click', () => {
      if (confirm('Disconnect from Sentiview?')) {
        chrome.storage.local.remove('svApiKey_amazon', () => {
          svApiKeyInput.value = '';
          svStatusDot.classList.remove('connected');
          svStatusPill.classList.remove('connected');
          svStatusText.innerText = 'Not connected';
          showAuthView();
        });
      }
    });
  }

  function showScraperView() {
    if(authView) authView.style.display = 'none';
    if(scraperView) scraperView.style.display = 'block';
  }

  function showAuthView() {
    if(authView) authView.style.display = 'flex';
    if(scraperView) scraperView.style.display = 'none';
  }
});
