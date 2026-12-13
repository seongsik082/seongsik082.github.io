#!/usr/bin/env ruby
# Compact context and deterministic gates for the scheduled blog writer.
require "yaml"
require "json"
require "date"
require "time"
require "digest"
require "open3"
require "fileutils"

module BlogAutomation
  ROOT = File.expand_path("..", __dir__)
  class Blocked < StandardError; end

  def self.command(*args)
    Open3.capture3(*args, chdir: ROOT)
  end

  def self.run!(*args)
    out, _err, status = command(*args)
    raise Blocked, "#{args.first(2).join(' ')} failed (exit #{status.exitstatus})" unless status.success?
    out.strip
  end

  def self.state_dir
    git_dir = run!("git", "rev-parse", "--git-dir")
    path = File.join(File.expand_path(git_dir, ROOT), "blog-automation")
    FileUtils.mkdir_p(path)
    path
  end

  def self.split_post(text)
    match = text.match(/\A---\r?\n(.*?)\r?\n---\r?\n/m)
    raise Blocked, "Missing front matter" unless match
    data = YAML.safe_load(match[1], permitted_classes: [Date, DateTime, Time])
    raise Blocked, "Front matter must be a mapping" unless data.is_a?(Hash)
    [data, text[match.end(0)..-1]]
  end

  def self.prose(body)
    body.split(/^## 참고한 공식 문서\s*$/).first.to_s.gsub(/^```[^\n]*\n.*?^```\s*$/m, "").strip
  end

  def self.post_index
    cache_path = File.join(state_dir, "post-index.json")
    cache = File.exist?(cache_path) ? JSON.parse(File.read(cache_path)) : {}
    updated = {}
    posts = Dir.glob(File.join(ROOT, "_posts", "*.md")).sort.map do |path|
      rel = path.delete_prefix(ROOT + "/")
      text = File.read(path, encoding: "UTF-8")
      sha = Digest::SHA256.hexdigest(text)
      entry = cache[rel]
      unless entry && entry["sha"] == sha
        data, body = split_post(text)
        entry = {
          "sha" => sha, "file" => rel, "title" => data["title"],
          "slug" => File.basename(path).sub(/\A\d{4}-\d{2}-\d{2}-/, "").sub(/\.md\z/, ""),
          "date" => Time.parse(data.fetch("date").to_s).iso8601,
          "tags" => data["tags"], "excerpt" => data["excerpt"],
          "example_domain" => data["example_domain"], "core_concept" => data["core_concept"],
          "headings" => body.scan(/^## (.+)$/).flatten.first(10),
          "intro" => prose(body).gsub(/\s+/, " ")[0, 280]
        }
      end
      updated[rel] = entry
      entry
    end
    File.write(cache_path, JSON.generate(updated))
    posts.sort_by { |post| [post["date"], post["file"]] }.reverse
  end

  def self.context(search = nil)
    posts = post_index
    if search
      terms = search.downcase.split
      matches = posts.select { |post| terms.all? { |term| JSON.generate(post).downcase.include?(term) } }
      return { status: "CONTEXT", matches: matches.first(3).map { |post| post.reject { |k, _| k == "sha" } }, total_matches: matches.length }
    end
    {
      status: "CONTEXT", total_posts: posts.length,
      recent8: posts.first(8).map { |post| post.reject { |k, _| k == "sha" } },
      older_catalog: posts.drop(8).map { |post| [post["slug"], post["title"]] }
    }
  end

  def self.prepare
    File.open(File.join(state_dir, "prepare.lock"), "w") do |lock|
      raise Blocked, "Another preparation is running" unless lock.flock(File::LOCK_EX | File::LOCK_NB)
      raise Blocked, "Run from the dedicated checkout main branch" unless run!("git", "branch", "--show-current") == "main"
      dirty = run!("git", "status", "--porcelain")
      raise Blocked, "Dedicated checkout has pending changes; inspect once, do not discard or retry in this run" unless dirty.empty?
      run!("git", "fetch", "--quiet", "origin", "main")
      ahead, = run!("git", "rev-list", "--left-right", "--count", "HEAD...origin/main").split.map(&:to_i)
      raise Blocked, "Unpushed local commits; inspect before publishing" unless ahead.zero?
      run!("git", "pull", "--quiet", "--ff-only", "origin", "main")
      guide = File.read(File.join(ROOT, "docs/writing-guide.md"))
      portfolio = YAML.safe_load(File.read(File.join(ROOT, "_data/portfolio.yml")))
      started = Time.now.getlocal("+09:00")
      state = { started_at: started.iso8601, base_sha: run!("git", "rev-parse", "HEAD"), guide_sha: Digest::SHA256.hexdigest(guide) }
      File.write(File.join(state_dir, "run.json"), JSON.generate(state))
      context.merge(status: "READY", run: state, writing_guide: guide, portfolio_highlights: portfolio.fetch("highlights"))
    end
  end

  def self.check(relative)
    unless relative && relative.match?(%r{\A_posts/\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.md\z})
      raise Blocked, "Expected one _posts/YYYY-MM-DD-english-slug.md path"
    end
    path = File.join(ROOT, relative)
    raise Blocked, "Post must be a regular file" unless File.file?(path) && !File.symlink?(path)
    data, body = split_post(File.read(path))
    errors = []
    out, err, status = command("ruby", "scripts/check_posts.rb")
    errors.concat((out + err).lines.map(&:strip).first(12)) unless status.success?
    _out, _err, status = command("git", "diff", "--check")
    errors << "git diff --check failed" unless status.success?
    errors << "Post has trailing whitespace" if File.readlines(path).any? { |line| line.match?(/[\t ]+\r?\n\z/) }
    errors << "excerpt exceeds 150 characters" if data["excerpt"].to_s.length > 150
    errors << "Backend tag is required" unless Array(data["tags"]).include?("Backend")
    errors << "+0900 date offset is required" unless Time.parse(data.fetch("date").to_s).utc_offset == 32_400
    chars = prose(body).length
    errors << "Prose must be 6000-9000 characters (got #{chars})" unless (6000..9000).cover?(chars)
    blocks = body.scan(/^```[^\n]*\n(.*?)^```\s*$/m).flatten.reject { |block| block.strip.empty? }.length
    errors << "At least 3 concrete code/config/SQL/test/log blocks are required" if blocks < 3
    refs = body.split(/^## 참고한 공식 문서\s*$/, 2)[1].to_s.scan(/\]\((https:\/\/[^)\s]+)\)/).flatten.uniq
    errors << "2-5 source links are required under 참고한 공식 문서" unless (2..5).cover?(refs.length)
    errors << "Example disclosure is required" unless body.match?(/^> .*예제.*(설명|재현|학습)/)
    state_path = File.join(state_dir, "run.json")
    if File.exist?(state_path)
      state = JSON.parse(File.read(state_path))
      errors << "Post date is later than preparation time" if Time.parse(data.fetch("date").to_s) > Time.parse(state.fetch("started_at"))
      guide_sha = Digest::SHA256.hexdigest(File.read(File.join(ROOT, "docs/writing-guide.md")))
      errors << "Writing guide changed; prepare again" unless guide_sha == state.fetch("guide_sha")
    end
    {
      status: errors.empty? ? "PASS" : "FAIL", file: relative, prose_characters: chars,
      artifacts: blocks, source_links: refs.length, errors: errors,
      manual_review_required: ["최근 4편 도메인·8편 핵심 개념 중복", "실무 사실·예제 구분", "대안 2개와 각 적용 제외 조건", "재현 결과·실패 시 첫 확인 지점", "공식 문서 직접 확인"]
    }
  end

  def self.main(argv)
    result = case argv.shift
             when "prepare" then prepare
             when "context" then context(argv.empty? ? nil : argv.join(" "))
             when "check" then check(argv.shift)
             else raise Blocked, "Usage: ruby scripts/blog_automation.rb prepare|context [query]|check _posts/FILE.md"
             end
    puts JSON.generate(result)
    result[:status] == "FAIL" ? 1 : 0
  rescue Blocked, KeyError, ArgumentError, Psych::Exception, JSON::ParserError => error
    puts JSON.generate(status: "BLOCKED", reason: error.message)
    2
  end
end

exit BlogAutomation.main(ARGV) if $PROGRAM_NAME == __FILE__
