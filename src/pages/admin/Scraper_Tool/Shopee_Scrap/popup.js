function scraperFunc(selectedFields) {
  const data = {};

  // Always collect the product link for CSV export
  data.productLink = window.location.href || "Not found";

  if (selectedFields.includes("productName")) {
    const h1 = document.querySelector("h1");
    data.productName = h1 ? h1.innerText.trim() : "Not found";
  }

  if (selectedFields.includes("price")) {
    const priceEl = document.querySelector(".IZPeQz");
    data.price = priceEl ? priceEl.innerText.trim() : "Not found";
  }

  if (selectedFields.includes("rating")) {
    const ratingEl = document.querySelector(".F9RHbS");
    data.rating = ratingEl ? ratingEl.innerText.trim() : "Not found";
  }

  if (selectedFields.includes("description")) {
    const headings = document.querySelectorAll("h2");
    let section = null;
    for (const h of headings) {
      if (h.innerText.trim().toLowerCase().includes("product description")) {
        section = h.closest("section") || h.parentElement;
        break;
      }
    }
    if (!section) section = document.querySelector(".I_DV_3");

    if (section) {
      const paragraphs = section.querySelectorAll("p");
      const lines = [...paragraphs].map((p) => p.innerText.trim()).filter((t) => t.length > 0);
      data.description = lines.length > 0 ? lines.join("\n") : "Not found";
    } else {
      data.description = "Not found";
    }
  }

  if (selectedFields.includes("category")) {
    const headings = document.querySelectorAll("h3");
    let container = null;
    for (const h of headings) {
      if (h.innerText.trim().toLowerCase() === "category") {
        container = h.parentElement;
        break;
      }
    }
    if (container) {
      const links = container.querySelectorAll("a");
      const categories = [...links].map((a) => a.innerText.trim()).filter((t) => t.length > 0 && t.toLowerCase() !== "shopee");
      data.category = categories.length > 0 ? categories.join(", ") : "Not found";
    } else {
      data.category = "Not found";
    }
  }

  if (selectedFields.includes("comments")) {
    let commentList = document.querySelector(".shopee-product-comment-list");
    if (!commentList) {
      const firstComment = document.querySelector("[data-cmtid]");
      if (firstComment) commentList = firstComment.parentElement;
    }

    if (commentList) {
      let comments = commentList.querySelectorAll("[data-cmtid]");
      if (comments.length === 0) comments = commentList.querySelectorAll(".q2b70q");

      const commentResults = [];
      comments.forEach((comment, i) => {
        const usernameEl = comment.querySelector(".InK5kS") || comment.querySelector(".d72He7 div");
        const username = usernameEl ? usernameEl.innerText.trim() : "Unknown";

        let stars = 0;
        const ratingContainer = comment.querySelector(".rGdC50") || comment.querySelector(".BnXxkm");
        if (ratingContainer) stars = ratingContainer.querySelectorAll("svg").length;

        const dateEl = comment.querySelector(".XYk981") || comment.querySelector(".j5ucs4 div");
        let dateText = "No date";
        if (dateEl) {
          const match = dateEl.innerText.match(/\d{4}-\d{2}-\d{2}/);
          dateText = match ? match[0] : dateEl.innerText.trim();
        }

        const reviewEl = comment.querySelector(".YNedDV") || comment.querySelector(".meQyXP div");
        const reviewText = reviewEl ? reviewEl.innerText.trim() : "No review text";

        commentResults.push({ index: i + 1, username, stars, date: dateText, review: reviewText });
      });
      data.comments = commentResults;
    } else {
      data.comments = [];
    }
  }

  // Images
  if (selectedFields.includes("image1") || selectedFields.includes("image2") || selectedFields.includes("image3")) {
    const urls = [];
    const thumbnails = document.querySelectorAll(".YM40Nc img, .YM40Nc source, .airUhU img, .airUhU source, [style*='background-image']");
    
    for (const el of thumbnails) {
      let url = "";
      if (el.tagName.toLowerCase() === "img") {
        url = el.src;
      } else if (el.tagName.toLowerCase() === "source") {
        url = el.srcset ? el.srcset.split(" ")[0] : "";
      } else if (el.style && el.style.backgroundImage) {
        url = el.style.backgroundImage.replace(/^url\(["']?/, "").replace(/["']?\)$/, "");
      }

      url = url ? url.trim() : "";
      
      if (url && !url.includes("data:image") && !urls.includes(url)) {
        urls.push(url);
      }
    }

    if (selectedFields.includes("image1")) data.image1 = urls.length > 0 ? urls[0] : "Not found";
    if (selectedFields.includes("image2")) data.image2 = urls.length > 1 ? urls[1] : "Not found";
    if (selectedFields.includes("image3")) data.image3 = urls.length > 2 ? urls[2] : "Not found";
  }

  // Shop Image and Shop Link
  if (selectedFields.includes("shopImage")) {
    const shopImgEl = document.querySelector('img[alt*="visit shop" i]') || 
                      document.querySelector('.shop-portrait picture img') ||
                      document.querySelector('.Vl1_kx picture img');
    data.shopImage = shopImgEl ? shopImgEl.src : "Not found";

    // Get the shop link from the <a> tag wrapping the shop image
    const shopLinkEl = shopImgEl ? shopImgEl.closest('a') : null;
    if (shopLinkEl && shopLinkEl.href) {
      data.shopLink = shopLinkEl.href;
    } else {
      // Fallback: try to find any link in the shop section
      const shopSection = document.querySelector('.page-product__shop') || document.querySelector('section.page-product__shop');
      const fallbackLink = shopSection ? shopSection.querySelector('a[href*="shop"]') : null;
      data.shopLink = fallbackLink ? fallbackLink.href : "Not found";
    }
  }

  // Shop Name
  if (selectedFields.includes("shopName")) {
    const shopNameEl = document.querySelector('.fV3TIn') || document.querySelector('.vLq_lO') || document.querySelector('.Vl1_kx .fV3TIn');
    data.shopName = shopNameEl ? shopNameEl.innerText.trim() : "Not found";
  }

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
  const baseHeaders = ["Platform", "Product Link", "Product Name", "Price", "Star Rating", "Product Description", "Category", "Shop Image", "Shop Link", "Shop Name", "Image 1", "Image 2", "Image 3"];
  const commentHeaders = ["Username", "Stars", "Date", "Reviews", "Total Reviews"];
  const allHeaders = [...baseHeaders, ...commentHeaders];

  // Count only reviews that have actual content
  const validReviewCount = (data.comments && data.comments.length > 0)
    ? data.comments.filter(c => c.review && c.review.trim() !== "" && c.review !== "No review text").length
    : 0;

  let csvRows = [];
  csvRows.push(allHeaders.map(h => `"${h}"`).join(","));

  // Helper to escape quotes and handle newlines in CSV
  const escapeCsv = (str) => {
    if (!str) return '""';
    return `"${String(str).replace(/"/g, '""')}"`;
  };

  const getBaseValue = (key) => escapeCsv(data[key] && data[key] !== "Not found" ? data[key] : "");

  comments.forEach((c, idx) => {
    const row = [
      escapeCsv("Shopee"), // Add Platform
      getBaseValue("productLink"),
      getBaseValue("productName"),
      getBaseValue("price"),
      getBaseValue("rating"),
      getBaseValue("description"),
      getBaseValue("category"),
      getBaseValue("shopImage"),
      getBaseValue("shopLink"),
      getBaseValue("shopName"),
      getBaseValue("image1"),
      getBaseValue("image2"),
      getBaseValue("image3"),
      escapeCsv(c.username || ""),
      escapeCsv(c.stars !== undefined ? c.stars : ""),
      escapeCsv(c.date || ""),
      escapeCsv(c.review || ""),
      idx === 0 ? escapeCsv(validReviewCount > 0 ? validReviewCount.toString() : "") : '""'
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
  link.setAttribute("download", `shopee_product_${new Date().getTime()}.csv`);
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
    const filename = `product_files/shopee_product_${new Date().getTime()}.csv`;
    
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
        platform: { stringValue: "Shopee" }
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
  chrome.storage.local.get(['svApiKey_shopee'], (result) => {
    if (result.svApiKey_shopee && result.svApiKey_shopee.startsWith('sv_shopee_')) {
      showScraperView();
    } else {
      showAuthView();
    }
  });

  svConnectBtn.addEventListener('click', async () => {
    const key = svApiKeyInput.value.trim();
    if (key.startsWith('sv_shopee_')) {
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
          chrome.storage.local.set({ svApiKey_shopee: key }, () => {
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
            chrome.storage.local.set({ svApiKey_shopee: key }, () => showScraperView());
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
      alert('Invalid API key format for Shopee. It must start with "sv_shopee_"');
    }
  });

  if (svLogoutBtn) {
    svLogoutBtn.addEventListener('click', () => {
      if (confirm('Disconnect from Sentiview?')) {
        chrome.storage.local.remove('svApiKey_shopee', () => {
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
