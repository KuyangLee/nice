function scraperFunc(selectedFields) {
  const data = {};

  // Always collect the business page link for CSV export
  data.businessLink = window.location.href || "Not found";

  if (selectedFields.includes("businessName")) {
    const h1 = document.querySelector('h1.y-css-olzveb') || document.querySelector('h1[class*="y-css"]') || document.querySelector("h1");
    data.businessName = h1 ? h1.innerText.trim() : "Not found";
  }

  if (selectedFields.includes("rating")) {
    // Yelp uses aria-label on the rating div, e.g. "5 star rating"
    const ratingEl = document.querySelector('[aria-label*="star rating"]') ||
                     document.querySelector('.i-stars');
    if (ratingEl) {
      const ariaLabel = ratingEl.getAttribute("aria-label") || "";
      const match = ariaLabel.match(/([\d.]+)/);
      data.rating = match ? match[1] : ratingEl.innerText.trim();
    } else {
      data.rating = "Not found";
    }
  }

  if (selectedFields.includes("reviewCount")) {
    // Look for review count text like "123 reviews"
    const reviewCountEl = document.querySelector('[data-testid="review-count"]') ||
                          document.querySelector('a[href*="reviews"]');
    if (reviewCountEl) {
      const text = reviewCountEl.innerText.trim();
      const match = text.match(/([\d,]+)/);
      data.reviewCount = match ? match[1] : text;
    } else {
      // Fallback: search for text containing "reviews"
      const spans = document.querySelectorAll("span, a, p");
      let found = false;
      for (const el of spans) {
        if (el.innerText && el.innerText.match(/^\d[\d,]*\s+reviews?$/i)) {
          const match = el.innerText.match(/([\d,]+)/);
          data.reviewCount = match ? match[1] : el.innerText.trim();
          found = true;
          break;
        }
      }
      if (!found) data.reviewCount = "Not found";
    }
  }

  if (selectedFields.includes("category")) {
    // Yelp categories are usually links inside a specific container
    const categoryLinks = document.querySelectorAll('[class*="categories"] a, a[href*="/search?find_desc"]');
    if (categoryLinks.length > 0) {
      const cats = [...categoryLinks].map(a => a.innerText.trim()).filter(t => t.length > 0);
      data.category = cats.length > 0 ? cats.join(", ") : "Not found";
    } else {
      // Fallback: look for category section
      const spans = document.querySelectorAll('span a[href*="biz_attribute"]');
      if (spans.length > 0) {
        data.category = [...spans].map(s => s.innerText.trim()).filter(t => t).join(", ");
      } else {
        data.category = "Not found";
      }
    }
  }

  if (selectedFields.includes("address")) {
    const addressEl = document.querySelector('[class*="address"]') ||
                      document.querySelector('address') ||
                      document.querySelector('p[class*="Map"]');
    if (addressEl) {
      data.address = addressEl.innerText.trim().replace(/\n/g, ", ");
    } else {
      // Fallback: look for "Get Directions" link nearby
      const dirLink = document.querySelector('a[href*="get_directions"]');
      if (dirLink) {
        const parent = dirLink.closest("div");
        data.address = parent ? parent.innerText.replace(/Get Directions/i, "").trim().replace(/\n/g, ", ") : "Not found";
      } else {
        data.address = "Not found";
      }
    }
  }

  if (selectedFields.includes("phone")) {
    const phoneEl = document.querySelector('p[class*="phone"]') ||
                    document.querySelector('[class*="phone"]');
    if (phoneEl) {
      data.phone = phoneEl.innerText.trim();
    } else {
      // Fallback: look for phone pattern in sidebar
      const sidebar = document.querySelector('aside') || document.querySelector('[class*="sidebar"]') || document.body;
      const allText = sidebar.querySelectorAll("p, span, div");
      let found = false;
      for (const el of allText) {
        const text = el.innerText || "";
        if (text.match(/\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/)) {
          data.phone = text.trim();
          found = true;
          break;
        }
      }
      if (!found) data.phone = "Not found";
    }
  }

  if (selectedFields.includes("website")) {
    const websiteLink = document.querySelector('a[href*="biz_redir"]') ||
                        document.querySelector('a[href*="redirect_url"]');
    if (websiteLink) {
      data.website = websiteLink.href || websiteLink.innerText.trim();
    } else {
      // Fallback: look for "Business website" text
      const spans = document.querySelectorAll("p, span, a");
      let found = false;
      for (const el of spans) {
        if (el.innerText && el.innerText.toLowerCase().includes("business website")) {
          const link = el.closest("div")?.querySelector("a");
          data.website = link ? link.href : "Not found";
          found = true;
          break;
        }
      }
      if (!found) data.website = "Not found";
    }
  }

  if (selectedFields.includes("hours")) {
    const hoursTable = document.querySelector('table[class*="hours"]') ||
                       document.querySelector('[class*="hours-table"]');
    if (hoursTable) {
      const rows = hoursTable.querySelectorAll("tr");
      const hourLines = [...rows].map(tr => {
        const cells = tr.querySelectorAll("th, td, p");
        return [...cells].map(c => c.innerText.trim()).join(": ");
      });
      data.hours = hourLines.join(" | ");
    } else {
      // Fallback
      const hoursSection = document.querySelector('[aria-label*="hours" i]');
      data.hours = hoursSection ? hoursSection.innerText.trim().replace(/\n/g, " | ") : "Not found";
    }
  }

  if (selectedFields.includes("priceRange")) {
    // Yelp uses $ symbols for price range
    const priceEl = document.querySelector('[class*="priceRange"]') ||
                    document.querySelector('[aria-label*="price range"]');
    if (priceEl) {
      data.priceRange = priceEl.innerText.trim() || priceEl.getAttribute("aria-label") || "Not found";
    } else {
      // Fallback: look for $$ text near categories
      const spans = document.querySelectorAll("span");
      let found = false;
      for (const el of spans) {
        if (el.innerText && /^\${1,4}$/.test(el.innerText.trim())) {
          data.priceRange = el.innerText.trim();
          found = true;
          break;
        }
      }
      if (!found) data.priceRange = "Not found";
    }
  }

  if (selectedFields.includes("photos")) {
    const urls = [];
    const images = document.querySelectorAll('.photo-box-img, img[src*="bphoto"], .photo-header-media img');

    for (const img of images) {
      let url = img.src || "";
      url = url.trim();
      if (url && !url.includes("data:image") && !urls.includes(url)) {
        urls.push(url);
      }
      if (urls.length >= 3) break; // Limit to 3 photos
    }

    data.photos = urls.length > 0 ? urls.join(" | ") : "Not found";
  }

  if (selectedFields.includes("reviews")) {
    const reviewItems = document.querySelectorAll('[class*="review__"] li, .review, [data-review-id]');

    if (reviewItems.length > 0) {
      const reviewResults = [];
      reviewItems.forEach((review, i) => {
        // Username
        const userEl = review.querySelector('[class*="user-passport"] a, a[href*="/user_details"]');
        const username = userEl ? userEl.innerText.trim() : "Unknown";

        // Stars
        let stars = 0;
        const starsEl = review.querySelector('[aria-label*="star rating"]') || review.querySelector('.i-stars');
        if (starsEl) {
          const ariaLabel = starsEl.getAttribute("aria-label") || "";
          const match = ariaLabel.match(/([\d.]+)/);
          stars = match ? parseFloat(match[1]) : 0;
        }

        // Date
        const dateEl = review.querySelector('[class*="date"]') || review.querySelector('span[class*="css"]');
        let dateText = "No date";
        if (dateEl) {
          const text = dateEl.innerText.trim();
          dateText = text || "No date";
        }

        // Review text
        const reviewTextEl = review.querySelector('[class*="comment"] span[lang], p[lang], [class*="review-content"] p');
        const reviewText = reviewTextEl ? reviewTextEl.innerText.trim() : "No review text";

        reviewResults.push({ index: i + 1, username, stars, date: dateText, review: reviewText });
      });
      data.reviews = reviewResults;
    } else {
      data.reviews = [];
    }
  }

  return data;
}

// Checkbox ID to field key mapping
const fieldMap = {
  chk_businessName: "businessName",
  chk_rating: "rating",
  chk_reviewCount: "reviewCount",
  chk_category: "category",
  chk_address: "address",
  chk_phone: "phone",
  chk_website: "website",
  chk_hours: "hours",
  chk_priceRange: "priceRange",
  chk_photos: "photos",
  chk_reviews: "reviews",
};

// Labels for display
const labelMap = {
  businessName: "Business Name",
  rating: "Rating",
  reviewCount: "Review Count",
  category: "Category",
  address: "Address",
  phone: "Phone Number",
  website: "Website",
  hours: "Hours",
  priceRange: "Price Range",
  photos: "Photos",
  reviews: "Reviews",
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
    if (key !== "reviews" && newData[key] && newData[key] !== "Not found") {
      if (lastScrapedData[key] !== newData[key]) {
        lastScrapedData[key] = newData[key];
        changed = true;
      }
    }
  }

  // Deduplicate reviews
  if (newData.reviews && newData.reviews.length > 0) {
    if (!lastScrapedData.reviews) lastScrapedData.reviews = [];
    
    // Create a Set of existing "unique signatures"
    const existingSignatures = new Set(
      lastScrapedData.reviews.map(c => `${c.username}|${c.date}|${c.review}`)
    );

    for (const newC of newData.reviews) {
      const sig = `${newC.username}|${newC.date}|${newC.review}`;
      if (!existingSignatures.has(sig)) {
        lastScrapedData.reviews.push(newC); // Add new review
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
    document.getElementById("exportCsvBtn").style.display = "none";
    return;
  }

  let output = "";
  let count = 0;

  for (const field of selectedFields) {
    if (field === "reviews") {
      const reviews = lastScrapedData.reviews || [];
      if (reviews.length === 0) {
        output += "\n--- Reviews ---\nNo reviews found. Scroll down to load reviews first.\n";
      } else {
        output += `\n--- Reviews (${reviews.length}) ---\n`;
        reviews.forEach((c, idx) => {
          c.index = idx + 1;
          output += `\n#${c.index} | ${c.username} | ${c.stars}★ | ${c.date}\n${c.review}\n`;
        });
        count += reviews.length;
      }
    } else {
      const value = lastScrapedData[field];
      if (value && value !== "Not found") count++;
      output += `${labelMap[field]}: ${value || "Not found"}\n`;
    }
  }

  resultsEl.value = output.trim();
  document.getElementById("dataCount").innerText = `Total Unique Data Retrieved: ${count}`;
  if (count > 0) document.getElementById("exportCsvBtn").style.display = "block";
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
          if (!isAuto) resultsEl.value = "❌ Failed to scrape. Make sure you're on a Yelp business page.";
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
    document.getElementById("results").value += "\n\n⚡ Auto-Scraping activated: Try shifting to a new page or clicking 'Next' on reviews...";
  } else {
    clearInterval(autoScrapeInterval);
    autoScrapeInterval = null;
    document.getElementById("results").value += "\n\n🛑 Auto-Scraping stopped.";
  }
});

// Export CSV
document.getElementById("exportCsvBtn").addEventListener("click", () => {
  if (!lastScrapedData) return;

  const data = lastScrapedData;
  const reviews = data.reviews && data.reviews.length > 0 ? data.reviews : [{}]; // default 1 row if no reviews

  // Headers
  const baseHeaders = ["Platform", "Business Link", "Business Name", "Rating", "Review Count", "Category", "Address", "Phone Number", "Website", "Hours", "Price Range", "Photos"];
  const reviewHeaders = ["Username", "Stars", "Date", "Reviews", "Total Reviews"];
  const allHeaders = [...baseHeaders, ...reviewHeaders];

  // Count only reviews that have actual content
  const validReviewCount = (data.reviews && data.reviews.length > 0)
    ? data.reviews.filter(c => c.review && c.review.trim() !== "" && c.review !== "No review text").length
    : 0;

  let csvRows = [];
  csvRows.push(allHeaders.map(h => `"${h}"`).join(","));

  // Helper to escape quotes and handle newlines in CSV
  const escapeCsv = (str) => {
    if (!str) return '""';
    return `"${String(str).replace(/"/g, '""')}"`;
  };

  const getBaseValue = (key) => escapeCsv(data[key] && data[key] !== "Not found" ? data[key] : "");

  reviews.forEach((c, idx) => {
    const row = [
      escapeCsv("Yelp"), // Platform
      getBaseValue("businessLink"),
      getBaseValue("businessName"),
      getBaseValue("rating"),
      getBaseValue("reviewCount"),
      getBaseValue("category"),
      getBaseValue("address"),
      getBaseValue("phone"),
      getBaseValue("website"),
      getBaseValue("hours"),
      getBaseValue("priceRange"),
      getBaseValue("photos"),
      escapeCsv(c.username || ""),
      escapeCsv(c.stars !== undefined ? c.stars : ""),
      escapeCsv(c.date || ""),
      escapeCsv(c.review || ""),
      idx === 0 ? escapeCsv(validReviewCount > 0 ? validReviewCount.toString() : "") : '""'
    ];
    csvRows.push(row.join(","));
  });

  const csvContent = csvRows.join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  
  // Create download link
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", `yelp_business_${new Date().getTime()}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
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
  chrome.storage.local.get(['svApiKey_yelp'], (result) => {
    if (result.svApiKey_yelp && result.svApiKey_yelp.startsWith('sv_yelp_')) {
      showScraperView();
    } else {
      showAuthView();
    }
  });

  svConnectBtn.addEventListener('click', async () => {
    const key = svApiKeyInput.value.trim();
    if (key.startsWith('sv_yelp_')) {
      svConnectBtn.innerText = 'Connecting...';
      svConnectBtn.disabled = true;
      
      try {
        const PROJECT_ID = "recipeapp-81cab"; // Real Firebase project ID
        const FB_API_KEY = "AIzaSyBL8xFH4nJ-jOvgtxQux7VuaIyMGMVptVI"; // Required for REST API
        
        const response = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/api_keys/${key}?updateMask.fieldPaths=isConnected&key=${FB_API_KEY}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: { isConnected: { booleanValue: true } } })
        });
        
        if (response.ok) {
          chrome.storage.local.set({ svApiKey_yelp: key }, () => {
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
            // Optional fallback if security rules block REST writes: Local override.
            alert('Connected locally! but Firestore rules blocked the status update on the web app.');
            chrome.storage.local.set({ svApiKey_yelp: key }, () => showScraperView());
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
      alert('Invalid API key format for Yelp. It must start with "sv_yelp_"');
    }
  });

  if (svLogoutBtn) {
    svLogoutBtn.addEventListener('click', () => {
      if (confirm('Disconnect from Sentiview?')) {
        chrome.storage.local.remove('svApiKey_yelp', () => {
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

