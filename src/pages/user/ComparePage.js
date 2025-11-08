import React from 'react';
import './ComparePage.css'; // Import your new CSS file

function ComparePage() {
  return (
    <div className="compare-page-container">
      <h1>Product Comparison</h1>
      <p>
        This is the compare page. You can start building your UI here!
      </p>
      {/* You could have a component here to select products,
        and then another component to display them side-by-side.
      */}
    </div>
  );
}

export default ComparePage;