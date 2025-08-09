import React, { useState, useEffect, useRef } from 'react';
import { SendHorizonal, Gem, Loader } from 'lucide-react';

// Main App Component
const App = () => {
    // State to store the chat history (messages)
    const [messages, setMessages] = useState([]);
    // State to store the user's current input
    const [input, setInput] = useState('');
    // State to track if the API is currently processing a request
    const [isLoading, setIsLoading] = useState(false);

    // Ref to automatically scroll the chat container to the bottom
    const messagesEndRef = useRef(null);

    // Prompt for the custom gem. You can customize this extensively.
    // Example: "You are a friendly and wise oracle who answers questions about ancient history."
    const customPrompt = "You are an advanced custom gem. Your purpose is to provide creative, helpful, and insightful responses. You should always be friendly and encouraging.";

    // Function to handle sending a message
    const sendMessage = async () => {
        if (!input.trim()) return; // Don't send empty messages

        const userMessage = { sender: 'user', text: input };
        // Add the user's message to the chat history
        setMessages(prevMessages => [...prevMessages, userMessage]);
        setInput(''); // Clear the input field
        setIsLoading(true); // Show the loading indicator

        // Prepare the chat history for the API call
        const chatHistory = [
            { role: "user", parts: [{ text: customPrompt }] }, // The initial prompt for the gem
            ...messages.map(msg => ({
                role: msg.sender === 'user' ? 'user' : 'model',
                parts: [{ text: msg.text }]
            })),
            { role: "user", parts: [{ text: input }] }
        ];

        // API call configuration
        const payload = {
            contents: chatHistory,
            // Configure response to be a simple text response
            generationConfig: {
                responseMimeType: "text/plain",
            }
        };

        const apiKey = ""; // API key will be provided automatically in the Canvas environment
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

        let retries = 0;
        const maxRetries = 5;
        const baseDelay = 1000; // 1 second

        const callApi = async () => {
            try {
                const response = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    // Handle non-ok responses with exponential backoff
                    if (retries < maxRetries) {
                        const delay = baseDelay * (2 ** retries);
                        retries++;
                        console.error(`API call failed with status ${response.status}. Retrying in ${delay}ms...`);
                        await new Promise(res => setTimeout(res, delay));
                        return callApi();
                    } else {
                        throw new Error(`API call failed after ${maxRetries} retries.`);
                    }
                }

                const result = await response.json();

                if (result.candidates && result.candidates.length > 0 &&
                    result.candidates[0].content && result.candidates[0].content.parts &&
                    result.candidates[0].content.parts.length > 0) {
                    const text = result.candidates[0].content.parts[0].text;
                    const gemMessage = { sender: 'gem', text: text };
                    // Add the gem's response to the chat history
                    setMessages(prevMessages => [...prevMessages, gemMessage]);
                } else {
                    console.error("Unexpected API response structure:", result);
                    const errorMessage = { sender: 'gem', text: "Sorry, I couldn't get a response. Please try again." };
                    setMessages(prevMessages => [...prevMessages, errorMessage]);
                }
            } catch (error) {
                console.error("Error fetching data from Gemini API:", error);
                const errorMessage = { sender: 'gem', text: "An error occurred while fetching the response. Please check your connection." };
                setMessages(prevMessages => [...prevMessages, errorMessage]);
            } finally {
                setIsLoading(false); // Hide the loading indicator
            }
        };

        callApi();
    };

    // Effect to scroll to the bottom of the messages container
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Handle key press for sending messages (e.g., Enter key)
    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !isLoading) {
            sendMessage();
        }
    };

    return (
        <div className="bg-gray-100 flex items-center justify-center min-h-screen p-4 font-inter">
            <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-2xl flex flex-col h-[80vh]">
                <div className="flex items-center space-x-3 mb-6 border-b pb-4">
                    <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full text-white">
                        <Gem className="text-xl" />
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-800">Custom Gem</h1>
                </div>

                <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                    {messages.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full text-gray-500 text-center p-4">
                            <Gem className="text-4xl text-gray-400 mb-4" />
                            <p className="text-lg">Hello! Ask me anything to get started.</p>
                        </div>
                    )}
                    {messages.map((msg, index) => (
                        <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`p-3 rounded-xl max-w-[80%] ${msg.sender === 'user'
                                ? 'bg-blue-500 text-white rounded-br-none'
                                : 'bg-gray-200 text-gray-800 rounded-bl-none'
                            }`}>
                                {msg.text}
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="p-3 bg-gray-200 text-gray-800 rounded-xl rounded-bl-none">
                                <Loader className="animate-spin text-xl" />
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                <div className="mt-6 flex space-x-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={handleKeyPress}
                        className="flex-1 p-3 border-2 border-gray-300 rounded-full focus:outline-none focus:border-blue-500 transition duration-300"
                        placeholder="Type your message..."
                        disabled={isLoading}
                    />
                    <button
                        onClick={sendMessage}
                        disabled={isLoading}
                        className={`p-3 rounded-full text-white transition-all duration-300 ${isLoading
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 shadow-md'
                        }`}
                    >
                        <SendHorizonal className="text-xl" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default App;
