To run the application, you would need to:

1.  **Start the Backend**:
    Navigate to the `downny-server` directory in your terminal and run:
    ```bash
    bun run --watch index.ts
    ```
    This will start the Elysia server with live-reloading.

2.  **Start the Frontend**:
    Navigate to the `downny-client` directory in another terminal and run:
    ```bash
    npm start
    ```
    This will start the React development server.

Please ensure you have `yt-dlp` installed on your system for the download functionality to work correctly. You can usually install it via `pip install yt-dlp` or your system's package manager.