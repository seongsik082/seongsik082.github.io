require "minitest/autorun"
require "tmpdir"
require "fileutils"
require_relative "../scripts/blog_automation"

class BlogAutomationTest < Minitest::Test
  Status = Struct.new(:exitstatus) do
    def success?; exitstatus.zero?; end
  end

  def setup
    @dir = Dir.mktmpdir("blog-automation-test-")
    @root = BlogAutomation::ROOT
    BlogAutomation.send(:remove_const, :ROOT)
    BlogAutomation.const_set(:ROOT, @dir)
    %w[_posts docs scripts .git/blog-automation].each { |path| FileUtils.mkdir_p(File.join(@dir, path)) }
    File.write(File.join(@dir, "docs/writing-guide.md"), "guide")
    @file = "_posts/2000-01-01-example.md"
    @calls = []
    @dirty = ""
    @ahead = 0
    write_post
  end

  def teardown
    BlogAutomation.send(:remove_const, :ROOT)
    BlogAutomation.const_set(:ROOT, @root)
    FileUtils.remove_entry(@dir)
  end

  def write_post(prose: "가" * 6100, sources: 2, date: "2000-01-01 08:55:00 +0900")
    text = <<~MD
      ---
      title: "검증 예제"
      date: #{date}
      tags: [SQL, Backend]
      excerpt: "테스트 원고"
      example_domain: "청구"
      core_concept: "선집계"
      ---
      > 이 글의 예제는 설명을 위해 구성했다.

      ## 쿼리 확인

      #{prose}

    MD
    3.times { text += "```sql\nSELECT 1;\n```\n\n" }
    text += "## 참고한 공식 문서\n\n"
    sources.times { |n| text += "- [출처 #{n}](https://www.postgresql.org/docs/current/#{n}.html)\n" }
    File.write(File.join(@dir, @file), text)
  end

  def with_commands
    fake = lambda do |*args|
      @calls << args
      output = case args
               when ["git", "rev-parse", "--git-dir"] then ".git"
               when ["git", "branch", "--show-current"] then "main"
               when ["git", "status", "--porcelain"] then @dirty
               when ["git", "rev-list", "--left-right", "--count", "HEAD...origin/main"] then "#{@ahead}\t0"
               when ["git", "rev-parse", "HEAD"] then "abc123"
               else ""
               end
      [output, "", Status.new(0)]
    end
    BlogAutomation.stub(:command, fake) { yield }
  end

  def test_dirty_checkout_stops_before_network
    @dirty = " M README.md"
    with_commands do
      error = assert_raises(BlogAutomation::Blocked) { BlogAutomation.prepare }
      assert_match(/pending changes/, error.message)
    end
    refute @calls.any? { |args| args.include?("fetch") || args.include?("pull") }
  end

  def test_unpushed_commits_stop_before_pull
    @ahead = 1
    with_commands { assert_raises(BlogAutomation::Blocked) { BlogAutomation.prepare } }
    refute @calls.any? { |args| args.include?("pull") }
  end

  def test_prepare_emits_latest_guide_and_compact_context
    File.write(File.join(@dir, "_data-ignored"), "not used")
    FileUtils.mkdir_p(File.join(@dir, "_data"))
    File.write(File.join(@dir, "_data/portfolio.yml"), "highlights:\n  - title: 검증 경험\n")
    with_commands do
      result = BlogAutomation.prepare
      assert_equal "READY", result[:status]
      assert_equal "guide", result[:writing_guide]
      assert_equal 1, result[:total_posts]
      assert_equal "청구", result[:recent8].first["example_domain"]
      refute result[:recent8].first.key?("sha")
    end
  end

  def test_cache_changes_when_post_content_changes
    with_commands do
      first = BlogAutomation.post_index.first
      write_post(prose: "나" * 6200)
      second = BlogAutomation.post_index.first
      refute_equal first["sha"], second["sha"]
      assert_includes second["intro"], "나"
    end
  end

  def test_content_gate_accepts_valid_post_and_still_requires_manual_review
    with_commands do
      result = BlogAutomation.check(@file)
      assert_equal "PASS", result[:status], result[:errors].inspect
      assert_equal 3, result[:artifacts]
      refute_empty result[:manual_review_required]
      assert @calls.include?(["ruby", "scripts/check_posts.rb"])
    end
  end

  def test_gate_rejects_short_post
    write_post(prose: "짧은 글")
    with_commands { assert_equal "FAIL", BlogAutomation.check(@file)[:status] }
  end

  def test_gate_rejects_missing_sources
    write_post(sources: 1)
    with_commands { assert_includes BlogAutomation.check(@file)[:errors], "2-5 source links are required under 참고한 공식 문서" }
  end

  def test_run_time_prevents_future_publication_date
    state = { started_at: "1999-12-31T23:00:00+09:00", guide_sha: Digest::SHA256.hexdigest("guide") }
    File.write(File.join(@dir, ".git/blog-automation/run.json"), JSON.generate(state))
    with_commands { assert_includes BlogAutomation.check(@file)[:errors], "Post date is later than preparation time" }
  end

  def test_path_traversal_is_rejected
    assert_raises(BlogAutomation::Blocked) { BlogAutomation.check("../README.md") }
  end
end
