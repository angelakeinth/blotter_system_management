# Adding Your Logo

To add your own logo image to the Barangay Blotter system:

## Steps:

1. **Place your logo file** in the `frontend/public/` folder
   - Supported formats: `.png`, `.jpg`, `.svg`, `.gif`
   - Recommended size: 48x48px to 100x100px
   - Recommended name: `logo.png` or `logo.svg`

2. **Update Login.jsx** (line ~35):
   ```jsx
   <div className="logo-container">
     <img src="/logo.png" alt="Logo" className="logo-image" />
     <h1>Barangay Blotter</h1>
   </div>
   ```

3. **Update Register.jsx** (line ~54):
   ```jsx
   <div className="logo-container">
     <img src="/logo.png" alt="Logo" className="logo-image" />
     <h1>Barangay Blotter</h1>
   </div>
   ```

4. **Update Layout.jsx** (line ~24):
   ```jsx
   <div className="sidebar-logo-container">
     <img src="/logo.png" alt="Logo" className="sidebar-logo-image" />
     <h2>Barangay Blotter</h2>
   </div>
   ```

## Notes:
- The logo will automatically scale to fit
- If your logo has a transparent background, it will work best
- SVG format is recommended for crisp display at any size
- After adding the logo, restart the development server if needed

