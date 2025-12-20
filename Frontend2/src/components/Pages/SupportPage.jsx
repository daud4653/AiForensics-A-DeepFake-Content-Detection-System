import React, { useState } from 'react';
import { 
  HelpCircle, 
  MessageCircle, 
  FileText, 
  Settings, 
  Phone, 
  Mail, 
  ChevronRight, 
  Search,
  ExternalLink
} from 'lucide-react';

const SupportPage = () => {
  // State for support categories and FAQs
  const [supportCategories, setSupportCategories] = useState([
    {
      id: 1,
      title: "Account Management",
      icon: <Settings className="w-6 h-6 text-cyan-400" />,
      description: "Help with your account settings, password resets, and profile updates."
    },
    {
      id: 2,
      title: "Billing & Payments",
      icon: <FileText className="w-6 h-6 text-cyan-400" />,
      description: "Questions about invoices, payment methods, and subscription plans."
    },
    {
      id: 3,
      title: "Technical Issues",
      icon: <HelpCircle className="w-6 h-6 text-cyan-400" />,
      description: "Troubleshooting common problems and bug reports."
    },
    {
      id: 4,
      title: "Feature Requests",
      icon: <MessageCircle className="w-6 h-6 text-cyan-400" />,
      description: "Suggest new features or improvements to our platform."
    }
  ]);

  // State for frequently asked questions
  const [faqs, setFaqs] = useState([
    {
      id: 1,
      question: "How do I reset my password?",
      answer: "To reset your password, click on the 'Forgot Password' link on the login page, enter your email address, and follow the instructions sent to your email."
    },
    {
      id: 2,
      question: "How can I update my billing information?",
      answer: "You can update your billing information by going to Account Settings > Billing > Payment Methods and selecting 'Edit' next to your current payment method."
    },
    {
      id: 3,
      question: "What payment methods do you accept?",
      answer: "We accept major credit cards (Visa, MasterCard, American Express), PayPal, and bank transfers for annual subscriptions."
    },
    {
      id: 4,
      question: "How do I cancel my subscription?",
      answer: "To cancel your subscription, go to Account Settings > Subscription > Cancel Subscription. Please note that refunds are processed according to our refund policy."
    }
  ]);

  // State for active FAQ (expanded accordion)
  const [activeFaq, setActiveFaq] = useState(null);

  // Toggle FAQ accordion
  const toggleFaq = (id) => {
    setActiveFaq(activeFaq === id ? null : id);
  };

  return (
    <div className="text-white font-['Orbitron'] min-h-screen w-full pb-16 px-6 md:px-12">
      <div className="max-w-7xl mx-auto bg-black/30 backdrop-blur-sm border border-cyan-500/30 rounded-2xl p-8 md:p-12 shadow-[0_0_50px_rgba(0,234,255,0.15)]">
        {/* Support Header */}
        <section className="text-center mb-20">
          <div className="inline-block relative">
            <h2 className="text-3xl md:text-4xl font-bold">Support Center</h2>
            <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
          </div>
          <p className="text-lg md:text-xl text-gray-300 mt-8 leading-relaxed">
            Find the answers you need with our comprehensive support resources
          </p>
          
          {/* Search Box */}
          <div className="relative max-w-xl mx-auto mt-10">
            <input
              type="text"
              placeholder="Search for help articles..."
              className="w-full py-3 px-4 pr-10 rounded-lg bg-gray-800/50 border border-gray-700/50 hover:border-cyan-500/50 focus:outline-none focus:border-cyan-500/50 text-white placeholder-gray-400"
            />
            <Search className="absolute right-3 top-3 text-cyan-400" />
          </div>
        </section>

        {/* Support Categories */}
        <section className="mb-20">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {supportCategories.map((category) => (
              <div key={category.id} className="group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300 flex flex-col h-full">
                <div className="p-8 flex-grow flex flex-col items-center">
                  <div className="mb-6 bg-cyan-500/10 p-4 rounded-full">
                    {category.icon}
                  </div>
                  <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors">{category.title}</h3>
                  <p className="text-gray-300 text-center leading-relaxed mb-4">
                    {category.description}
                  </p>
                  <button className="mt-auto group flex items-center gap-2 text-cyan-400 py-2 px-4 rounded-lg transition-all duration-300">
                    <span>Browse Topics</span>
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Frequently Asked Questions */}
        <section className="mb-20">
          <div className="text-center mb-12">
            <div className="inline-block relative">
              <h2 className="text-3xl font-bold">Frequently Asked Questions</h2>
              <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
            </div>
          </div>
          <div className="space-y-4">
            {faqs.map((faq) => (
              <div key={faq.id} className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300">
                <button
                  className="flex justify-between items-center w-full p-4 text-left hover:bg-gray-700/20 transition-colors duration-200"
                  onClick={() => toggleFaq(faq.id)}
                >
                  <span className="font-medium text-white hover:text-cyan-300 transition-colors duration-200">{faq.question}</span>
                  <ChevronRight className={`w-5 h-5 text-cyan-400 transform transition-transform ${activeFaq === faq.id ? 'rotate-90' : ''}`} />
                </button>
                {activeFaq === faq.id && (
                  <div className="p-4 pt-0 border-t border-gray-700/50 bg-gray-800/30">
                    <p className="text-gray-300">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Contact Section */}
        <section>
          <div className="text-center mb-12">
            <div className="inline-block relative">
              <h2 className="text-3xl font-bold">Get In Touch</h2>
              <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"></div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300 flex flex-col h-full">
              <div className="p-8 flex flex-col items-center">
                <div className="mb-6 bg-cyan-500/10 p-4 rounded-full">
                  <Phone className="w-7 h-7 text-cyan-400" />
                </div>
                <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors">Call Us</h3>
                <p className="text-gray-300 text-center mb-4">Available Mon-Fri, 9am-5pm ET</p>
                <p className="text-cyan-400 font-medium">+1 (555) 123-4567</p>
              </div>
            </div>
            
            <div className="group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300 flex flex-col h-full">
              <div className="p-8 flex flex-col items-center">
                <div className="mb-6 bg-cyan-500/10 p-4 rounded-full">
                  <Mail className="w-7 h-7 text-cyan-400" />
                </div>
                <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors">Email Support</h3>
                <p className="text-gray-300 text-center mb-4">We'll respond within 24 hours</p>
                <p className="text-cyan-400 font-medium">support@example.com</p>
              </div>
            </div>
            
            <div className="group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 hover:border-cyan-500/50 transition-all duration-300 flex flex-col h-full">
              <div className="p-8 flex flex-col items-center">
                <div className="mb-6 bg-cyan-500/10 p-4 rounded-full">
                  <MessageCircle className="w-7 h-7 text-cyan-400" />
                </div>
                <h3 className="text-2xl font-bold mb-3 text-white group-hover:text-cyan-300 transition-colors">Live Chat</h3>
                <p className="text-gray-300 text-center mb-6">Available 24/7 for urgent issues</p>
                <button className="group flex items-center gap-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 py-3 px-6 rounded-lg border border-cyan-500/30 transition-all duration-300">
                  Start Chat
                  <ExternalLink className="ml-1 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default SupportPage;